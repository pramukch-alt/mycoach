import { useState } from 'react';
import { db } from './db';
import { OverviewTab } from './components/OverviewTab';
import { WeightTab } from './components/WeightTab';
import { LiftTab } from './components/LiftTab';
import { CardioTab } from './components/CardioTab';
import { DietTab } from './components/DietTab';
import { 
  BarChart2, 
  Scale, 
  Dumbbell, 
  Zap, 
  Apple, 
  Download, 
  HeartHandshake 
} from 'lucide-react';

type Tab = 'overview' | 'weight' | 'lift' | 'cardio' | 'diet';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  // Helper to escape CSV cell contents if they contain commas or quotes
  const escapeCSV = (val: any) => {
    if (val === undefined || val === null) return '';
    let str = String(val).trim();
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      str = str.replace(/"/g, '""');
      return `"${str}"`;
    }
    return str;
  };

  // CSV Exporter Functions
  const handleExportData = async () => {
    try {
      // 1. Export Weight History
      const weightLogs = await db.weightLogs.orderBy('date').toArray();
      const weightCSVHeaders = ['Date', 'Weight (kg)', 'Notes'];
      const weightCSVRows = weightLogs.map(log => [
        escapeCSV(log.date),
        escapeCSV(log.weight),
        escapeCSV(log.notes || '')
      ]);
      triggerDownload('weight_history.csv', [weightCSVHeaders, ...weightCSVRows]);

      // 2. Export Workout Logs
      const workoutLogs = await db.workoutLogs.orderBy('date').toArray();
      const workoutCSVHeaders = [
        'Date',
        'Type',
        'Exercise ID',
        'Exercise Name',
        'Set Number',
        'Weight (kg)',
        'Reps',
        'RPE (1-10)',
        'Duration (min)',
        'Distance (km)',
        'Avg HR (bpm)',
        'Pace (min/km)',
        'Speed (km/h)',
        'Completed',
        'Notes'
      ];
      const workoutCSVRows = workoutLogs.map(log => [
        escapeCSV(log.date),
        escapeCSV(log.type),
        escapeCSV(log.exerciseId),
        escapeCSV(log.exerciseName),
        escapeCSV(log.setNumber ?? ''),
        escapeCSV(log.weight ?? ''),
        escapeCSV(log.reps ?? ''),
        escapeCSV(log.rpe ?? ''),
        escapeCSV(log.duration ?? ''),
        escapeCSV(log.distance ?? ''),
        escapeCSV(log.avgHr ?? ''),
        escapeCSV(log.pace ?? ''),
        escapeCSV(log.speed ?? ''),
        escapeCSV(log.completed ? 'TRUE' : 'FALSE'),
        escapeCSV(log.notes ?? '')
      ]);
      triggerDownload('workout_logs.csv', [workoutCSVHeaders, ...workoutCSVRows]);

      // 3. Export Nutrition Logs
      const nutritionLogs = await db.nutritionLogs.orderBy('date').toArray();
      const nutritionCSVHeaders = [
        'Date',
        'Meal Name',
        'Food Name',
        'Calories (kcal)',
        'Protein (g)'
      ];
      const nutritionCSVRows: string[][] = [];
      nutritionLogs.forEach(meal => {
        meal.items.forEach(item => {
          nutritionCSVRows.push([
            escapeCSV(meal.date),
            escapeCSV(meal.mealName),
            escapeCSV(item.name || 'Unnamed Food'),
            escapeCSV(item.calories),
            escapeCSV(item.protein)
          ]);
        });
      });
      triggerDownload('nutrition_logs.csv', [nutritionCSVHeaders, ...nutritionCSVRows]);

    } catch (err) {
      console.error('Failed to export CSV database tables:', err);
      alert('Error exporting CSV files. Check console logs for details.');
    }
  };

  const triggerDownload = (filename: string, grid: string[][]) => {
    // Generate CSV content
    const csvContent = '\uFEFF' + grid.map(row => row.join(',')).join('\n'); // Add UTF-8 BOM
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    // Create hidden download link
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Render appropriate tab component
  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewTab />;
      case 'weight':
        return <WeightTab />;
      case 'lift':
        return <LiftTab />;
      case 'cardio':
        return <CardioTab />;
      case 'diet':
        return <DietTab />;
      default:
        return <OverviewTab />;
    }
  };

  return (
    <>
      {/* Persistent Header */}
      <header className="app-header">
        <div className="app-title-container">
          <HeartHandshake className="app-logo" size={24} />
          <h1 className="app-title">MyCoach</h1>
        </div>
        
        <button 
          className="btn-export" 
          onClick={handleExportData}
          title="Export CSV logs for Weight, Workouts, and Nutrition"
        >
          <Download size={15} />
          <span>Export Data</span>
        </button>
      </header>

      {/* Main View Area */}
      <main className="app-content">
        {renderTabContent()}
      </main>

      {/* Persistent 5-Tab Navigation Bar */}
      <nav className="bottom-nav">
        <button 
          className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <BarChart2 size={20} />
          <span>Overview</span>
        </button>
        
        <button 
          className={`nav-item ${activeTab === 'weight' ? 'active' : ''}`}
          onClick={() => setActiveTab('weight')}
        >
          <Scale size={20} />
          <span>Weight</span>
        </button>
        
        <button 
          className={`nav-item ${activeTab === 'lift' ? 'active' : ''}`}
          onClick={() => setActiveTab('lift')}
        >
          <Dumbbell size={20} />
          <span>Lift</span>
        </button>
        
        <button 
          className={`nav-item ${activeTab === 'cardio' ? 'active' : ''}`}
          onClick={() => setActiveTab('cardio')}
        >
          <Zap size={20} />
          <span>Cardio</span>
        </button>
        
        <button 
          className={`nav-item ${activeTab === 'diet' ? 'active' : ''}`}
          onClick={() => setActiveTab('diet')}
        >
          <Apple size={20} />
          <span>Diet</span>
        </button>
      </nav>
    </>
  );
}
