export interface School {
  officeCode: string;
  officeName: string;
  schoolCode: string;
  schoolName: string;
  address: string;
}

export interface Meal {
  mealCode: string; // "1": 조식, "2": 중식, "3": 석식
  mealName: string;
  menuList: string[];
  calories: string;
  originInfo: string[];
  nutritionInfo: string[];
}

export interface SavedSchool {
  school: School;
  savedAt: string;
}

export interface LunchReviewState {
  [mealCode: string]: {
    review: string;
    loading: boolean;
    error: string | null;
  };
}
