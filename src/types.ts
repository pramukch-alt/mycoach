export interface UserProfile {
  name: string;
  height: number; // in cm
  targetWeight: number; // in kg
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
}

export interface WeightLog {
  id?: number;
  date: string; // YYYY-MM-DD
  weight: number; // in kg
  notes?: string;
}

export interface WorkoutLog {
  id?: number;
  date: string; // YYYY-MM-DD
  exerciseId: string;
  exerciseName: string;
  type: 'weight' | 'cardio';
  // Weight training fields
  setNumber?: number;
  weight?: number; // in kg
  reps?: number;
  completed?: boolean;
  // Cardio fields
  duration?: number; // in minutes
  distance?: number; // in km
  avgHr?: number; // in bpm
  pace?: string; // MM:SS
  speed?: number; // km/h
  // Common fields
  rpe?: number; // 1-10 scale
  notes?: string;
}

export interface FoodItem {
  id: string; // unique item id inside meal
  name: string;
  calories: number;
  protein: number;
}

export interface MealLog {
  id?: number;
  date: string; // YYYY-MM-DD
  mealName: string; // e.g., "Breakfast", "Lunch"
  items: FoodItem[]; // JSON stringified in DB, parsed in UI
}

export interface ExerciseMaster {
  exerciseId: string;
  exerciseName: string;
  movementType: string;
  primaryTarget: string;
  secondaryTarget: string;
  equipment: string;
  mechanics: string;
}

export interface CardioMaster {
  exerciseId: string;
  exerciseName: string;
  movementType: string;
  primaryTarget: string;
  secondaryTarget: string;
  equipment: string;
  mechanics: string;
}
