import Dexie, { type Table } from 'dexie';
import {
  type UserProfile,
  type WeightLog,
  type WorkoutLog,
  type MealLog,
  type ExerciseMaster,
  type CardioMaster
} from './types';

// Import raw CSV data using Vite's ?raw import suffix
import exercisesRaw from './assets/exercises_master.csv?raw';
import cardioRaw from './assets/cardio_master.csv?raw';

// Helper function to parse CSV files
function parseCSV(csvText: string): string[][] {
  const lines: string[][] = [];
  let row: string[] = [];
  let inQuotes = false;
  let currentVal = '';
  
  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(currentVal.trim());
      currentVal = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++; // skip LF
      }
      row.push(currentVal.trim());
      if (row.length > 1 || (row.length === 1 && row[0] !== '')) {
        lines.push(row);
      }
      row = [];
      currentVal = '';
    } else {
      currentVal += char;
    }
  }
  
  if (row.length > 0 || currentVal !== '') {
    row.push(currentVal.trim());
    lines.push(row);
  }
  
  return lines;
}

export class FitnessDatabase extends Dexie {
  exercises!: Table<ExerciseMaster, string>;
  cardio!: Table<CardioMaster, string>;
  userProfile!: Table<{ key: string; value: any }, string>;
  weightLogs!: Table<WeightLog, number>;
  workoutLogs!: Table<WorkoutLog, number>;
  nutritionLogs!: Table<MealLog, number>;

  constructor() {
    super('FitnessDatabase');
    
    // Define tables and indices
    this.version(1).stores({
      exercises: 'exerciseId, exerciseName, primaryTarget',
      cardio: 'exerciseId, exerciseName, primaryTarget',
      userProfile: 'key',
      weightLogs: '++id, &date',
      workoutLogs: '++id, date, exerciseId, type, [date+exerciseId]',
      nutritionLogs: '++id, date, mealName'
    });

    // Populate database hook on first installation
    this.on('populate', () => {
      console.log('Seeding database with master exercise data...');
      
      // 1. Seed weight exercises
      try {
        const exercisesRows = parseCSV(exercisesRaw);
        if (exercisesRows.length > 1) {
          const exercisesToInsert: ExerciseMaster[] = [];
          // Skip header row
          for (let i = 1; i < exercisesRows.length; i++) {
            const cols = exercisesRows[i];
            if (cols.length >= 7 && cols[0].startsWith('EX-')) {
              exercisesToInsert.push({
                exerciseId: cols[0],
                exerciseName: cols[1],
                movementType: cols[2],
                primaryTarget: cols[3],
                secondaryTarget: cols[4],
                equipment: cols[5],
                mechanics: cols[6]
              });
            }
          }
          this.exercises.bulkAdd(exercisesToInsert);
          console.log(`Successfully seeded ${exercisesToInsert.length} weight exercises.`);
        }
      } catch (err) {
        console.error('Error seeding weight exercises:', err);
      }

      // 2. Seed cardio exercises
      try {
        const cardioRows = parseCSV(cardioRaw);
        if (cardioRows.length > 1) {
          const cardioToInsert: CardioMaster[] = [];
          for (let i = 1; i < cardioRows.length; i++) {
            const cols = cardioRows[i];
            if (cols.length >= 7 && cols[0].startsWith('EX-')) {
              cardioToInsert.push({
                exerciseId: cols[0],
                exerciseName: cols[1],
                movementType: cols[2],
                primaryTarget: cols[3],
                secondaryTarget: cols[4],
                equipment: cols[5],
                mechanics: cols[6]
              });
            }
          }
          this.cardio.bulkAdd(cardioToInsert);
          console.log(`Successfully seeded ${cardioToInsert.length} cardio exercises.`);
        }
      } catch (err) {
        console.error('Error seeding cardio exercises:', err);
      }

      // 3. Seed default user profile
      const defaultProfile: UserProfile = {
        name: 'Guest User',
        height: 175,
        targetWeight: 75.0,
        dailyCalorieGoal: 2000,
        dailyProteinGoal: 150
      };
      
      this.userProfile.bulkAdd([
        { key: 'profile', value: defaultProfile }
      ]);
      console.log('Successfully seeded default user profile.');
    });
  }

  // Helper method to retrieve user profile
  async getProfile(): Promise<UserProfile> {
    const record = await this.userProfile.get('profile');
    if (record) {
      return record.value;
    }
    const defaultProfile: UserProfile = {
      name: 'Guest User',
      height: 175,
      targetWeight: 75.0,
      dailyCalorieGoal: 2000,
      dailyProteinGoal: 150
    };
    await this.userProfile.put({ key: 'profile', value: defaultProfile });
    return defaultProfile;
  }

  // Helper method to update user profile
  async updateProfile(profile: UserProfile): Promise<void> {
    await this.userProfile.put({ key: 'profile', value: profile });
  }
}

export const db = new FitnessDatabase();
