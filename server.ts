import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// JSON parsing middleware
app.use(express.json());

// Initialize GoogleGenAI client (safe backend initialization)
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not set.");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// 1. NEIS School Search Proxy API
// GET /api/schools?keyword=...
app.get("/api/schools", async (req, res) => {
  const keyword = req.query.keyword as string;
  if (!keyword || keyword.trim().length < 2) {
    return res.status(400).json({ error: "검색어는 최소 2글자 이상 입력해 주세요." });
  }

  try {
    const url = `https://open.neis.go.kr/hub/schoolInfo?Type=json&pIndex=1&pSize=50&SCHUL_NM=${encodeURIComponent(
      keyword.trim()
    )}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.schoolInfo) {
      const rows = data.schoolInfo[1].row;
      const formattedSchools = rows.map((row: any) => ({
        officeCode: row.ATPT_OFCDC_SC_CODE,
        officeName: row.ATPT_OFCDC_SC_NM,
        schoolCode: row.SD_SCHUL_CODE,
        schoolName: row.SCHUL_NM,
        address: row.ORG_RDNMA || "주소 정보 없음",
      }));
      return res.json({ schools: formattedSchools });
    } else if (data.RESULT && data.RESULT.CODE === "INFO-200") {
      return res.json({ schools: [] }); // No data found is returned as empty list
    } else {
      const errorCode = data.RESULT?.CODE || "UNKNOWN";
      const errorMsg = data.RESULT?.MESSAGE || "학교 정보를 불러오는 중 오류가 발생했습니다.";
      return res.status(500).json({ error: `[${errorCode}] ${errorMsg}` });
    }
  } catch (error: any) {
    console.error("School search error:", error);
    return res.status(500).json({ error: "학교 검색에 실패했습니다. 네트워크 상태를 확인하세요." });
  }
});

// 2. NEIS Lunch Menu Proxy API
// GET /api/lunch?officeCode=...&schoolCode=...&date=...
app.get("/api/lunch", async (req, res) => {
  const { officeCode, schoolCode, date } = req.query as {
    officeCode: string;
    schoolCode: string;
    date: string;
  };

  if (!officeCode || !schoolCode || !date) {
    return res.status(400).json({ error: "필수 파라미터(officeCode, schoolCode, date)가 누락되었습니다." });
  }

  try {
    const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_YMD=${date}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.mealServiceDietInfo) {
      const rows = data.mealServiceDietInfo[1].row;
      const meals = rows.map((row: any) => {
        // Clean meal dishes by removing allergen codes (e.g., "우동 (1.5.6.9.13)" -> "우동")
        // NEIS allergy pattern: parenthesis with numbers and dots
        const rawDish = row.DDISH_NM || "";
        const cleanedDish = rawDish
          .split("<br/>")
          .map((item: string) => item.replace(/\([^)]*\)/g, "").trim())
          .filter((item: string) => item.length > 0);

        return {
          mealCode: row.MMEAL_SC_CODE, // 1: 조식, 2: 중식, 3: 석식
          mealName: row.MMEAL_SC_NM,
          menuList: cleanedDish,
          calories: row.CAL_INFO || "",
          originInfo: row.ORPLC_INFO ? row.ORPLC_INFO.split("<br/>").filter(Boolean) : [],
          nutritionInfo: row.NTR_INFO ? row.NTR_INFO.split("<br/>").filter(Boolean) : [],
        };
      });
      return res.json({ meals });
    } else if (data.RESULT && data.RESULT.CODE === "INFO-200") {
      return res.json({ meals: [] }); // No lunch service on that day
    } else {
      const errorCode = data.RESULT?.CODE || "UNKNOWN";
      const errorMsg = data.RESULT?.MESSAGE || "급식 정보를 불러오는 중 오류가 발생했습니다.";
      return res.status(500).json({ error: `[${errorCode}] ${errorMsg}` });
    }
  } catch (error: any) {
    console.error("Lunch fetch error:", error);
    return res.status(500).json({ error: "급식 정보를 가져오는 데 실패했습니다." });
  }
});

// 3. Gemini API Lunch Review Generation Route
// POST /api/gemini/review
app.post("/api/gemini/review", async (req, res) => {
  const { menu, schoolName, mealName, date } = req.body as {
    menu: string[];
    schoolName: string;
    mealName: string;
    date: string;
  };

  if (!menu || !Array.isArray(menu) || menu.length === 0) {
    return res.status(400).json({ error: "메뉴 목록이 없거나 올바르지 않습니다." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Gemini API 키가 설정되지 않았습니다. AI 스튜디오의 Secrets에서 설정을 완료해 주세요.",
    });
  }

  try {
    const ai = getGeminiClient();
    const formattedDate = `${date.substring(0, 4)}년 ${date.substring(4, 6)}월 ${date.substring(6, 8)}일`;
    
    const prompt = `학교: ${schoolName}
급식 시간: ${mealName}
날짜: ${formattedDate}
메뉴: ${menu.join(", ")}

위 급식 메뉴를 맛보고 평가하는 친근하고 재치 넘치는 한국어 "AI 한줄평"을 작성해 주세요.
조건:
1. 급식 메뉴의 조합, 어울림, 혹은 특정 반찬의 치명적인 매력을 유쾌하고 기발하게 짚어내야 합니다.
2. 학생들이 진짜 할 법한 리액션이나 유머러스한 비유를 섞어주면 좋습니다. (예: "오늘 돈까스 나오는 날? 4교시 종 치자마자 우사인 볼트 빙의 각", "이 조합은 밥 두 공기 순삭각이죠")
3. 어조는 급식체, 친근한 반말(또는 존댓말), 혹은 귀여운 급식 평가단 컨셉 중 하나로 자연스럽고 생동감 있게 써주세요.
4. 너무 형식적이거나 기계적인 설명(예: "영양소가 고르게 포함된 훌륭한 식단입니다")은 절대로 피하세요.
5. 오직 1~2문장의 아주 재미있고 중독성 있는 한 줄 감상평만 리턴해 주세요. (글자 수 40자~100자 사이)
6. 큰따옴표나 다른 수식어구 없이 텍스트 자체만 출력하세요.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.85,
        topP: 0.95,
      },
    });

    const reviewText = response.text?.trim() || "오늘 급식은 말문이 막히게 조화롭습니다! 😎";
    return res.json({ review: reviewText });
  } catch (error: any) {
    console.error("Gemini API error:", error);
    return res.status(500).json({ error: "AI 한줄평 생성 도중 오류가 발생했습니다." });
  }
});

// Setup Vite Dev Server / Static Hosting
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

startServer();
