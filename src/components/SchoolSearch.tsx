import React, { useState, useEffect } from "react";
import { Search, School as SchoolIcon, MapPin, Sparkles, Smile, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { School } from "../types";

interface SchoolSearchProps {
  onSelectSchool: (school: School) => void;
  selectedSchool: School | null;
}

export default function SchoolSearch({ onSelectSchool, selectedSchool }: SchoolSearchProps) {
  const [keyword, setKeyword] = useState("");
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [recentSchools, setRecentSchools] = useState<School[]>([]);

  // Load recent schools on mount
  useEffect(() => {
    const saved = localStorage.getItem("recent_schools");
    if (saved) {
      try {
        setRecentSchools(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse recent schools", e);
      }
    }
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!keyword || keyword.trim().length < 2) {
      setError("학교명을 최소 2글자 이상 입력해주세요.");
      return;
    }

    setLoading(true);
    setError(null);
    setIsSearching(true);

    try {
      const res = await fetch(`/api/schools?keyword=${encodeURIComponent(keyword.trim())}`);
      const data = await res.json();

      if (res.ok) {
        setSchools(data.schools || []);
        if (data.schools.length === 0) {
          setError("검색 결과가 없습니다. 정확한 학교명으로 검색해보세요!");
        }
      } else {
        setError(data.error || "학교 정보를 검색하지 못했습니다.");
      }
    } catch (err) {
      setError("네트워크 연결 상태를 확인해주세요.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (school: School) => {
    onSelectSchool(school);
    setIsSearching(false);
    setKeyword("");
    setSchools([]);
    setError(null);

    // Save to recent schools in localStorage
    const updated = [school, ...recentSchools.filter((s) => s.schoolCode !== school.schoolCode)].slice(0, 5);
    setRecentSchools(updated);
    localStorage.setItem("recent_schools", JSON.stringify(updated));
  };

  const removeRecentSchool = (schoolCode: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = recentSchools.filter((s) => s.schoolCode !== schoolCode);
    setRecentSchools(updated);
    localStorage.setItem("recent_schools", JSON.stringify(updated));
  };

  return (
    <div id="school-search-section" className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <SchoolIcon className="w-6 h-6 text-emerald-500" />
            학교 설정하기
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            조회하고 싶은 학교를 검색하여 등록해주세요.
          </p>
        </div>

        {selectedSchool && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 bg-emerald-50 text-emerald-700 font-semibold px-4 py-2.5 rounded-xl border border-emerald-100 text-sm max-w-fit"
          >
            <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
            <span>{selectedSchool.schoolName}</span>
            <span className="text-xs text-emerald-600/70 font-normal">({selectedSchool.officeName})</span>
          </motion.div>
        )}
      </div>

      {/* Search Bar Form */}
      <form onSubmit={handleSearch} className="relative flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            id="school-input"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="학교 이름을 검색하세요 (예: 한빛중, 제주초)"
            className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none transition-all duration-200"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
        </div>
        <button
          type="submit"
          id="search-button"
          disabled={loading}
          className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-medium px-6 py-3.5 rounded-xl transition-all shadow-sm shadow-emerald-600/10 hover:shadow-emerald-600/20 disabled:bg-slate-300 disabled:shadow-none flex items-center gap-2 shrink-0 cursor-pointer"
        >
          {loading ? "검색 중..." : "검색"}
        </button>
      </form>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="text-sm text-rose-500 bg-rose-50 p-3.5 rounded-xl border border-rose-100 mt-4 flex items-center gap-2"
          >
            <Smile className="w-4 h-4 rotate-180 shrink-0 text-rose-400" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search results or Recent Schools */}
      <div className="mt-6">
        <AnimatePresence mode="wait">
          {isSearching ? (
            <motion.div
              key="search-results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">검색 결과</span>
                <button
                  type="button"
                  onClick={() => {
                    setIsSearching(false);
                    setKeyword("");
                    setSchools([]);
                    setError(null);
                  }}
                  className="text-xs text-slate-400 hover:text-slate-600 font-medium flex items-center gap-1 cursor-pointer"
                >
                  닫기 <X className="w-3 h-3" />
                </button>
              </div>

              {schools.length > 0 && (
                <div id="school-results-list" className="max-h-64 overflow-y-auto divide-y divide-slate-50 border border-slate-100 rounded-xl overflow-hidden bg-white">
                  {schools.map((school) => (
                    <motion.div
                      whileHover={{ backgroundColor: "#f8fafc" }}
                      key={school.schoolCode}
                      onClick={() => handleSelect(school)}
                      className="p-4 flex items-start justify-between gap-4 cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-slate-700 hover:text-emerald-600 flex items-center gap-1.5">
                          <span>{school.schoolName}</span>
                          <span className="text-xs text-slate-400 font-normal">| {school.officeName}</span>
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{school.address}</span>
                        </div>
                      </div>
                      <span className="text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-lg font-medium shrink-0">
                        선택
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            recentSchools.length > 0 && (
              <motion.div
                key="recent-schools"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">최근 선택한 학교</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {recentSchools.map((school) => (
                    <motion.div
                      key={school.schoolCode}
                      whileHover={{ scale: 1.01, borderColor: "#10b981" }}
                      onClick={() => onSelectSchool(school)}
                      className={`p-3.5 border rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        selectedSchool?.schoolCode === school.schoolCode
                          ? "border-emerald-500 bg-emerald-50/20 shadow-sm"
                          : "border-slate-100 hover:border-slate-300 bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                          <SchoolIcon className="w-4 h-4 text-emerald-600" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-700 text-sm truncate">{school.schoolName}</div>
                          <div className="text-[11px] text-slate-400 truncate">{school.officeName}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => removeRecentSchool(school.schoolCode, e)}
                        className="text-slate-300 hover:text-slate-500 p-1 rounded-full hover:bg-slate-100 shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
