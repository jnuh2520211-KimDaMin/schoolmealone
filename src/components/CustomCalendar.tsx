import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock } from "lucide-react";
import { motion } from "motion/react";

interface CustomCalendarProps {
  selectedDate: string; // YYYYMMDD
  onSelectDate: (dateStr: string) => void;
}

export default function CustomCalendar({ selectedDate, onSelectDate }: CustomCalendarProps) {
  const today = new Date();
  
  // Parse selectedDate (YYYYMMDD) or default to today
  const initialDate = (() => {
    if (selectedDate && selectedDate.length === 8) {
      const y = parseInt(selectedDate.substring(0, 4));
      const m = parseInt(selectedDate.substring(4, 6)) - 1;
      const d = parseInt(selectedDate.substring(6, 8));
      return new Date(y, m, d);
    }
    return today;
  })();

  const [currentMonth, setCurrentMonth] = useState(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  // Days in month
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday, 1 is Monday ...
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Generate calendar days array
  const calendarCells: (Date | null)[] = [];
  
  // Shift firstDayOfMonth so Monday is 0, Sunday is 6
  // Standard JS: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  // We want: Mon, Tue, Wed, Thu, Fri, Sat, Sun
  const adjustedStartDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  // Add empty cells for preceding month
  for (let i = 0; i < adjustedStartDay; i++) {
    calendarCells.push(null);
  }

  // Add cells for current month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarCells.push(new Date(year, month, i));
  }

  const navigateMonth = (direction: "prev" | "next") => {
    if (direction === "prev") {
      setCurrentMonth(new Date(year, month - 1, 1));
    } else {
      setCurrentMonth(new Date(year, month + 1, 1));
    }
  };

  const formatDateToString = (d: Date): string => {
    const yStr = d.getFullYear().toString();
    const mStr = (d.getMonth() + 1).toString().padStart(2, "0");
    const dStr = d.getDate().toString().padStart(2, "0");
    return `${yStr}${mStr}${dStr}`;
  };

  const isSelected = (d: Date): boolean => {
    return formatDateToString(d) === selectedDate;
  };

  const isToday = (d: Date): boolean => {
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  };

  const selectToday = () => {
    const todayStr = formatDateToString(today);
    onSelectDate(todayStr);
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  // Human-readable date label for chosen day
  const getSelectedDateLabel = () => {
    if (!selectedDate || selectedDate.length !== 8) return "";
    const y = selectedDate.substring(0, 4);
    const m = selectedDate.substring(4, 6);
    const d = selectedDate.substring(6, 8);
    
    // Get day of week
    const jsDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    const weekdays = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
    return `${parseInt(m)}월 ${parseInt(d)}일 (${weekdays[jsDate.getDay()]})`;
  };

  const weekdaysKorean = ["월", "화", "수", "목", "금", "토", "일"];

  return (
    <div id="calendar-card" className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-emerald-500" />
          날짜 선택
        </h3>
        <button
          type="button"
          onClick={selectToday}
          className="text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium px-2.5 py-1.5 rounded-lg border border-emerald-100 cursor-pointer transition-all flex items-center gap-1"
        >
          <Clock className="w-3.5 h-3.5" />
          오늘로 이동
        </button>
      </div>

      {/* Calendar Navigation */}
      <div className="flex items-center justify-between mb-4 bg-slate-50 p-2 rounded-xl border border-slate-100">
        <button
          type="button"
          onClick={() => navigateMonth("prev")}
          className="p-1.5 hover:bg-white rounded-lg text-slate-600 hover:text-slate-800 transition-all border border-transparent hover:border-slate-200/50 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-bold text-slate-700 text-sm md:text-base">
          {year}년 {month + 1}월
        </span>
        <button
          type="button"
          onClick={() => navigateMonth("next")}
          className="p-1.5 hover:bg-white rounded-lg text-slate-600 hover:text-slate-800 transition-all border border-transparent hover:border-slate-200/50 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Weekdays */}
      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {weekdaysKorean.map((day, idx) => (
          <span
            key={day}
            className={`text-xs font-semibold py-1 ${
              idx === 5 ? "text-blue-500" : idx === 6 ? "text-rose-500" : "text-slate-400"
            }`}
          >
            {day}
          </span>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 flex-1">
        {calendarCells.map((date, idx) => {
          if (!date) {
            return <div key={`empty-${idx}`} className="aspect-square" />;
          }

          const selected = isSelected(date);
          const current = isToday(date);
          const dayStr = formatDateToString(date);
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;

          return (
            <motion.button
              whileTap={{ scale: 0.95 }}
              key={dayStr}
              type="button"
              onClick={() => onSelectDate(dayStr)}
              className={`aspect-square flex flex-col items-center justify-center rounded-xl text-sm font-medium relative cursor-pointer transition-all ${
                selected
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10"
                  : current
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : isWeekend
                  ? "text-slate-400 hover:bg-slate-50"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{date.getDate()}</span>
              {current && !selected && (
                <span className="absolute bottom-1 w-1 h-1 bg-emerald-600 rounded-full" />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Selected Date Summary */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
        <span className="text-slate-400">선택된 날짜</span>
        <span className="font-bold text-slate-700">{getSelectedDateLabel()}</span>
      </div>
    </div>
  );
}
