import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Flame,
  RotateCw,
  Copy,
  Check,
  AlertCircle,
  Soup,
  Coffee,
  Moon,
  Info,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { School, Meal, LunchReviewState } from "../types";

interface MealListProps {
  school: School | null;
  dateStr: string; // YYYYMMDD
}

export default function MealList({ school, dateStr }: MealListProps) {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<LunchReviewState>({});
  const [copiedReviewId, setCopiedReviewId] = useState<string | null>(null);

  // Fetch lunch meals when school or date changes
  useEffect(() => {
    if (!school) return;

    const fetchLunch = async () => {
      setLoading(true);
      setError(null);
      setMeals([]);
      setReviews({}); // clear previous reviews

      try {
        const res = await fetch(
          `/api/lunch?officeCode=${school.officeCode}&schoolCode=${school.schoolCode}&date=${dateStr}`
        );
        const data = await res.json();

        if (res.ok) {
          setMeals(data.meals || []);
          if (data.meals && data.meals.length > 0) {
            // Automatically fetch Gemini reviews for loaded meals
            data.meals.forEach((meal: Meal) => {
              getAIReview(meal);
            });
          }
        } else {
          setError(data.error || "급식 정보를 불러오지 못했습니다.");
        }
      } catch (err) {
        setError("서버와의 통신에 실패했습니다.");
      } finally {
        setLoading(false);
      }
    };

    fetchLunch();
  }, [school, dateStr]);

  // Request a Gemini review for a specific meal
  const getAIReview = async (meal: Meal) => {
    if (!school) return;

    setReviews((prev) => ({
      ...prev,
      [meal.mealCode]: { review: "", loading: true, error: null },
    }));

    try {
      const res = await fetch("/api/gemini/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menu: meal.menuList,
          schoolName: school.schoolName,
          mealName: meal.mealName,
          date: dateStr,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setReviews((prev) => ({
          ...prev,
          [meal.mealCode]: { review: data.review, loading: false, error: null },
        }));
      } else {
        setReviews((prev) => ({
          ...prev,
          [meal.mealCode]: {
            review: "",
            loading: false,
            error: data.error || "한줄평을 받아오지 못했습니다.",
          },
        }));
      }
    } catch (err) {
      setReviews((prev) => ({
        ...prev,
        [meal.mealCode]: {
          review: "",
          loading: false,
          error: "네트워크 통신 중 오류가 발생했습니다.",
        },
      }));
    }
  };

  const handleCopyReview = (mealCode: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedReviewId(mealCode);
    setTimeout(() => setCopiedReviewId(null), 2000);
  };

  // Get corresponding meal icon and color
  const getMealHeaderStyles = (mealCode: string) => {
    switch (mealCode) {
      case "1": // 조식
        return {
          icon: <Coffee className="w-5 h-5 text-amber-500" />,
          titleColor: "text-amber-700",
          bgColor: "bg-amber-50/55 border-amber-100",
          tagBg: "bg-amber-500/10 text-amber-700",
        };
      case "3": // 석식
        return {
          icon: <Moon className="w-5 h-5 text-indigo-500" />,
          titleColor: "text-indigo-700",
          bgColor: "bg-indigo-50/55 border-indigo-100",
          tagBg: "bg-indigo-500/10 text-indigo-700",
        };
      case "2": // 중식
      default:
        return {
          icon: <Soup className="w-5 h-5 text-emerald-500" />,
          titleColor: "text-emerald-700",
          bgColor: "bg-emerald-50/55 border-emerald-100",
          tagBg: "bg-emerald-500/10 text-emerald-700",
        };
    }
  };

  // Render initial instruction if no school is set
  if (!school) {
    return (
      <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
          <Soup className="w-8 h-8 text-slate-400" />
        </div>
        <h3 className="font-bold text-slate-700 text-lg">학교를 먼저 설정해 주세요</h3>
        <p className="text-sm text-slate-400 mt-1 max-w-sm">
          상단에서 학교명을 입력하고 등록하시면, 오늘의 급식 메뉴와 AI의 위트 있는 한줄평을 감상할 수 있습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Loading state for meal details */}
      {loading && (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 flex flex-col items-center justify-center shadow-sm min-h-[300px]">
          <div className="relative w-12 h-12 mb-4">
            <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
          </div>
          <h3 className="font-semibold text-slate-700 text-base">급식 정보를 불러오는 중...</h3>
          <p className="text-xs text-slate-400 mt-1">나이스 교육정보 개방포털에서 실시간으로 가져옵니다.</p>
        </div>
      )}

      {/* Network / General error */}
      {error && !loading && (
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-6 text-center flex flex-col items-center justify-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mb-2" />
          <h3 className="font-bold text-rose-800 text-base">급식 조회를 실패했습니다</h3>
          <p className="text-sm text-rose-600 mt-1 max-w-sm">{error}</p>
        </div>
      )}

      {/* Success state - Menu list empty */}
      {!loading && !error && meals.length === 0 && (
        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <Info className="w-7 h-7 text-slate-400" />
          </div>
          <h3 className="font-bold text-slate-700 text-lg">오늘 제공되는 급식 정보가 없습니다</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-xs">
            주말, 공휴일, 혹은 학교 재량휴업일일 수 있습니다. 달력에서 평일을 선택해보세요!
          </p>
        </div>
      )}

      {/* Main Meal Display Grid */}
      {!loading && !error && meals.length > 0 && (
        <div className="grid grid-cols-1 gap-6">
          {meals.map((meal) => {
            const style = getMealHeaderStyles(meal.mealCode);
            const reviewState = reviews[meal.mealCode] || { review: "", loading: false, error: null };

            return (
              <motion.div
                key={meal.mealCode}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col lg:flex-row"
              >
                {/* Left Side: Meal Menu Card */}
                <div className="p-6 md:p-8 lg:w-1/2 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-100">
                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-xl border ${style.bgColor}`}>
                          {style.icon}
                        </div>
                        <h3 className={`text-lg font-bold ${style.titleColor}`}>
                          {meal.mealName}
                        </h3>
                      </div>
                      
                      {meal.calories && (
                        <div className="flex items-center gap-1 text-slate-500 bg-slate-100/70 px-2.5 py-1.5 rounded-lg text-xs font-semibold">
                          <Flame className="w-3.5 h-3.5 text-rose-500 fill-rose-500/10" />
                          <span>{meal.calories}</span>
                        </div>
                      )}
                    </div>

                    {/* Dishes list */}
                    <div className="space-y-2 mt-4">
                      {meal.menuList.map((dish, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2.5 py-2 px-3 hover:bg-slate-50 rounded-xl transition-all"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                          <span className="font-semibold text-slate-700 text-sm md:text-base">
                            {dish}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Nutrition notes (subtle toggle can be integrated, showing calorie details) */}
                  <div className="mt-6 pt-4 border-t border-slate-50 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[11px] text-slate-400 bg-slate-50 px-2 py-1 rounded">
                      알레르기 필터링 완료
                    </span>
                    {meal.originInfo.length > 0 && (
                      <span className="text-[11px] text-slate-400 bg-slate-50 px-2 py-1 rounded max-w-[200px] truncate" title={meal.originInfo.join(", ")}>
                        원산지: {meal.originInfo[0]}...
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Side: Gemini AI Review Component */}
                <div className="p-6 md:p-8 lg:w-1/2 bg-gradient-to-br from-emerald-50/20 to-teal-50/10 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-emerald-600/10 flex items-center justify-center">
                          <Sparkles className="w-4 h-4 text-emerald-600" />
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm md:text-base">
                          🤖 AI 급식 평론가의 한줄평
                        </h4>
                      </div>

                      {/* Control buttons */}
                      {!reviewState.loading && reviewState.review && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyReview(meal.mealCode, reviewState.review)}
                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                            title="한줄평 복사"
                          >
                            {copiedReviewId === meal.mealCode ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => getAIReview(meal)}
                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                            title="새로운 평론 생성"
                          >
                            <RotateCw className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Review content area */}
                    <div className="min-h-[120px] flex flex-col justify-center">
                      <AnimatePresence mode="wait">
                        {reviewState.loading ? (
                          <motion.div
                            key="loader"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col gap-2.5"
                          >
                            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mb-1">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span>Gemini 3.5 Flash가 맛을 분석하는 중...</span>
                            </div>
                            <div className="h-3 bg-slate-200/60 rounded-full w-full animate-pulse" />
                            <div className="h-3 bg-slate-200/60 rounded-full w-4/5 animate-pulse" />
                            <div className="h-3 bg-slate-200/60 rounded-full w-2/3 animate-pulse" />
                          </motion.div>
                        ) : reviewState.error ? (
                          <motion.div
                            key="error"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="bg-rose-50 border border-rose-100 rounded-xl p-3 text-xs text-rose-600 flex items-start gap-2"
                          >
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold">평가 불가</p>
                              <p className="mt-0.5">{reviewState.error}</p>
                              <button
                                type="button"
                                onClick={() => getAIReview(meal)}
                                className="mt-2 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-1 rounded hover:bg-rose-200 cursor-pointer"
                              >
                                재시도
                              </button>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="content"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white/80 border border-emerald-100/50 rounded-2xl p-4 md:p-5 shadow-sm relative overflow-hidden"
                          >
                            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                            <p className="text-slate-800 font-medium text-sm md:text-base leading-relaxed break-keep">
                              "{reviewState.review}"
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Playful footer note */}
                  <div className="mt-6 text-slate-400 text-[11px] leading-relaxed">
                    💡 한줄평은 AI가 메뉴의 조합을 분석해 유희용으로 작성한 것이며, 실제 조리법이나 맛과 무관할 수 있습니다.
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
