/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sparkles, Utensils, HelpCircle, School as SchoolIcon, Heart, Calendar } from "lucide-react";
import { motion } from "motion/react";
import SchoolSearch from "./components/SchoolSearch";
import CustomCalendar from "./components/CustomCalendar";
import MealList from "./components/MealList";
import { School } from "./types";

const getTodayString = (): string => {
  const d = new Date();
  const y = d.getFullYear().toString();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const date = d.getDate().toString().padStart(2, "0");
  return `${y}${m}${date}`;
};

export default function App() {
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());

  // Load saved school on mount
  useEffect(() => {
    const saved = localStorage.getItem("selected_school");
    if (saved) {
      try {
        setSelectedSchool(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved school", e);
      }
    }
  }, []);

  const handleSelectSchool = (school: School) => {
    setSelectedSchool(school);
    localStorage.setItem("selected_school", JSON.stringify(school));
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
  };

  const formatDisplayDate = (dateStr: string) => {
    if (dateStr.length !== 8) return dateStr;
    const y = dateStr.substring(0, 4);
    const m = dateStr.substring(4, 6);
    const d = dateStr.substring(6, 8);
    return `${y}년 ${parseInt(m)}월 ${parseInt(d)}일`;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col font-sans selection:bg-emerald-500/10 selection:text-emerald-700">
      {/* 1. Header Navigation */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shadow-md shadow-emerald-600/15">
              <Utensils className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-800 tracking-tight text-base md:text-lg flex items-center gap-1.5">
                오늘의 급식 <span className="text-emerald-600 font-extrabold">AI</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider -mt-0.5">
                Lunch & Reviewer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {selectedSchool && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100/80 px-3 py-1.5 rounded-full border border-slate-200/50">
                <SchoolIcon className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-medium truncate max-w-[150px]">{selectedSchool.schoolName}</span>
              </div>
            )}
            <a
              href="#instructions-section"
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all"
              title="이용 방법"
            >
              <HelpCircle className="w-5 h-5" />
            </a>
          </div>
        </div>
      </header>

      {/* 2. Hero Visual Section */}
      <section className="bg-gradient-to-b from-white to-transparent pt-8 pb-4">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold px-3.5 py-1.5 rounded-full border border-emerald-100 mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>나이스 급식 API & Gemini 3.5 Flash 실시간 분석</span>
          </motion.div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight max-w-2xl mx-auto">
            매일 만나는 우리 학교 급식과 <br className="sm:hidden" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">
              유쾌한 AI 평론가 한줄평
            </span>
          </h2>
          <p className="text-sm md:text-base text-slate-500 mt-3 max-w-md mx-auto">
            전국의 학교를 검색하고 날짜를 클릭해보세요. <br />
            구글 Gemini가 유머러스하고 생동감 있는 평가를 전해 드립니다.
          </p>
        </div>
      </section>

      {/* 3. Main content Layout */}
      <main className="max-w-6xl mx-auto w-full px-4 py-6 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column (4 cols on desktop): Control Board */}
        <div className="lg:col-span-5 space-y-6">
          {/* School Selector */}
          <SchoolSearch onSelectSchool={handleSelectSchool} selectedSchool={selectedSchool} />
          
          {/* Custom Month Calendar */}
          <CustomCalendar selectedDate={selectedDate} onSelectDate={handleSelectDate} />
        </div>

        {/* Right column (7 cols on desktop): Meals list and reviews */}
        <div className="lg:col-span-7 space-y-6">
          {selectedSchool && (
            <div className="bg-white border border-slate-100 p-4 px-5 rounded-2xl shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">급식 조회 일자</span>
              </div>
              <span className="text-sm font-bold text-slate-700 bg-emerald-500/5 px-3 py-1 rounded-lg text-emerald-700 border border-emerald-500/10">
                {formatDisplayDate(selectedDate)}
              </span>
            </div>
          )}
          <MealList school={selectedSchool} dateStr={selectedDate} />
        </div>
      </main>

      {/* 4. Instructions Section */}
      <section id="instructions-section" className="max-w-4xl mx-auto w-full px-4 py-12 mt-12 border-t border-slate-200/50">
        <h3 className="text-lg font-bold text-slate-800 text-center mb-6">사용 가이드 및 주요 기능</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm text-center">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mx-auto mb-3 text-emerald-600 font-bold">1</div>
            <h4 className="font-semibold text-sm text-slate-700">학교 검색 및 등록</h4>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              학교 이름 두 글자 이상으로 전국의 학교를 검색하세요. 선택한 학교 정보는 자동 저장되어 재접속 시 유지됩니다.
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm text-center">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mx-auto mb-3 text-emerald-600 font-bold">2</div>
            <h4 className="font-semibold text-sm text-slate-700">달력 날짜 탐색</h4>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              달력으로 주말, 평일 등 원하는 날짜를 직관적으로 탐색할 수 있으며, 클릭 한 번으로 간편하게 조회가 이루어집니다.
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm text-center">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mx-auto mb-3 text-emerald-600 font-bold">3</div>
            <h4 className="font-semibold text-sm text-slate-700">AI 한줄평 재생성</h4>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              급식 메뉴마다 Gemini AI의 유머러스하고 맛있는 평가가 출력됩니다. 마음에 들지 않으면 새로고침 버튼을 눌러보세요!
            </p>
          </div>
        </div>
      </section>

      {/* 5. Footer */}
      <footer className="bg-white border-t border-slate-100 py-8 text-center text-xs text-slate-400">
        <div className="flex items-center justify-center gap-1 mb-2">
          <span>Made with</span>
          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          <span>using NEIS API & Google Gemini AI</span>
        </div>
        <p className="max-w-md mx-auto px-4">
          &copy; 2026 오늘부터 급식왕. 이 앱은 안전한 서버 환경에서 API Key를 보관하여 사용자 프라이버시와 보안을 지킵니다.
        </p>
      </footer>
    </div>
  );
}
