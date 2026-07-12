import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { type UserProfile } from '../types';
import { User, Target, Flame, Activity, Edit2, Check } from 'lucide-react';

export const OverviewTab: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [profileForm, setProfileForm] = useState<UserProfile>({
    name: 'Guest User',
    height: 175,
    targetWeight: 75,
    dailyCalorieGoal: 2000,
    dailyProteinGoal: 150
  });

  // Get date string for today (local time YYYY-MM-DD)
  const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD format

  // Live queries
  const profileRecord = useLiveQuery(() => db.userProfile.get('profile'));
  const latestWeightLog = useLiveQuery(async () => {
    const logs = await db.weightLogs.orderBy('date').toArray();
    return logs[logs.length - 1];
  });
  
  const todayMeals = useLiveQuery(() => 
    db.nutritionLogs.where('date').equals(todayStr).toArray()
  );

  const weeklyWorkoutsCount = useLiveQuery(async () => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoStr = sevenDaysAgo.toLocaleDateString('en-CA');
    
    // Get all workouts logged in the last 7 days
    const logs = await db.workoutLogs
      .where('date')
      .aboveOrEqual(sevenDaysAgoStr)
      .toArray();
      
    // Count distinct combinations of date + exerciseId as one workout session
    const distinctWorkouts = new Set(logs.map(l => `${l.date}_${l.exerciseId}`));
    return distinctWorkouts.size;
  });

  const todayActivities = useLiveQuery(async () => {
    const workouts = await db.workoutLogs.where('date').equals(todayStr).toArray();
    const weight = await db.weightLogs.where('date').equals(todayStr).first();
    const meals = await db.nutritionLogs.where('date').equals(todayStr).toArray();

    const list: { type: string; title: string; meta: string }[] = [];
    if (weight) {
      list.push({ type: 'Weight', title: 'Bodyweight Logged', meta: `${weight.weight} kg` });
    }
    
    // Group workouts
    const uniqueWorkouts = new Set(workouts.map(w => w.exerciseName));
    uniqueWorkouts.forEach(name => {
      const exerciseSets = workouts.filter(w => w.exerciseName === name);
      const isCardio = exerciseSets.some(w => w.type === 'cardio');
      if (isCardio) {
        const cardioItem = exerciseSets[0];
        const detail = cardioItem.distance 
          ? `${cardioItem.distance} km in ${cardioItem.duration}m`
          : `${cardioItem.duration}m logged`;
        list.push({ type: 'Cardio', title: name, meta: detail });
      } else {
        const completedSets = exerciseSets.filter(s => s.completed).length;
        list.push({ type: 'Lift', title: name, meta: `${completedSets} set(s) completed` });
      }
    });

    meals.forEach(m => {
      const totalCal = m.items.reduce((sum, item) => sum + item.calories, 0);
      const totalProt = m.items.reduce((sum, item) => sum + item.protein, 0);
      list.push({ type: 'Diet', title: m.mealName, meta: `${totalCal} kcal | ${totalProt}g protein` });
    });

    return list;
  });

  // Sync profileForm with database record
  useEffect(() => {
    if (profileRecord) {
      setProfileForm(profileRecord.value);
    }
  }, [profileRecord]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await db.updateProfile(profileForm);
    setIsEditing(false);
  };

  // Calculations
  const currentWeight = latestWeightLog?.weight || 0;
  const targetWeight = profileForm.targetWeight;
  const weightDiff = currentWeight ? (currentWeight - targetWeight).toFixed(1) : '0.0';

  const calorieGoal = profileForm.dailyCalorieGoal;
  const proteinGoal = profileForm.dailyProteinGoal;

  let totalCaloriesToday = 0;
  let totalProteinToday = 0;

  if (todayMeals) {
    todayMeals.forEach(meal => {
      meal.items.forEach(item => {
        totalCaloriesToday += Number(item.calories) || 0;
        totalProteinToday += Number(item.protein) || 0;
      });
    });
  }

  return (
    <div className="animate-fade-in">
      {/* Welcome & Profile Summary Card */}
      <div className="card">
        <div className="card-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={20} />
            <span>Profile Dashboard</span>
          </div>
          <button 
            className="btn-secondary" 
            style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '12px' }}
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? <Check size={14} /> : <Edit2 size={14} />}
          </button>
        </div>

        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="white-surface animate-fade-in" style={{ margin: 0 }}>
            <div className="form-group">
              <label className="form-label">Display Name</label>
              <input
                type="text"
                className="input-control"
                value={profileForm.name}
                onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label className="form-label">Height (cm)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  className="input-control"
                  value={profileForm.height}
                  onChange={e => setProfileForm({ ...profileForm, height: parseInt(e.target.value) || 0 })}
                  required
                />
              </div>
              <div>
                <label className="form-label">Target Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  className="input-control"
                  value={profileForm.targetWeight}
                  onChange={e => setProfileForm({ ...profileForm, targetWeight: parseFloat(e.target.value) || 0 })}
                  required
                />
              </div>
            </div>
            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label className="form-label">Calorie Goal (kcal)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  className="input-control"
                  value={profileForm.dailyCalorieGoal}
                  onChange={e => setProfileForm({ ...profileForm, dailyCalorieGoal: parseInt(e.target.value) || 0 })}
                  required
                />
              </div>
              <div>
                <label className="form-label">Protein Goal (g)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  className="input-control"
                  value={profileForm.dailyProteinGoal}
                  onChange={e => setProfileForm({ ...profileForm, dailyProteinGoal: parseInt(e.target.value) || 0 })}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn-primary" style={{ padding: '10px' }}>
              Save Changes
            </button>
          </form>
        ) : (
          <div style={{ padding: '4px 0' }}>
            <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Hello, {profileForm.name}!</h2>
            <p style={{ fontSize: '13px', opacity: 0.7, marginTop: '2px' }}>
              Height: {profileForm.height} cm | Weight Target: {profileForm.targetWeight} kg
            </p>
          </div>
        )}
      </div>

      {/* Main Stats Banners */}
      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-val" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Activity size={18} className="stat-logo" style={{ color: 'var(--accent-color)' }} />
            <span>{weeklyWorkoutsCount ?? 0}</span>
          </div>
          <div className="stat-lbl">7-Day Workouts</div>
        </div>

        <div className="stat-box">
          <div className="stat-val" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Target size={18} className="stat-logo" style={{ color: currentWeight ? 'var(--text-color)' : '#a5b1c2' }} />
            <span>{currentWeight ? `${currentWeight}` : '--'}</span>
            <span className="stat-unit" style={{ fontSize: '11px', opacity: 0.6 }}>kg</span>
          </div>
          <div className="stat-lbl">
            {currentWeight ? (
              Number(weightDiff) > 0 ? `${weightDiff} kg above target` : `${Math.abs(Number(weightDiff))} kg to target`
            ) : (
              'Weight Log Required'
            )}
          </div>
        </div>
      </div>

      {/* Nutrition Summary Tracker */}
      <div className="card">
        <div className="card-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Flame size={20} />
            <span>Nutrition Goals Today</span>
          </div>
        </div>
        
        <div className="white-surface" style={{ marginBottom: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '14px', fontWeight: 600 }}>
            <span>Calories</span>
            <span>{totalCaloriesToday} / {calorieGoal} kcal</span>
          </div>
          <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-color)', borderRadius: '4px', overflow: 'hidden' }}>
            <div 
              style={{ 
                width: `${Math.min((totalCaloriesToday / (calorieGoal || 1)) * 100, 100)}%`, 
                height: '100%', 
                backgroundColor: totalCaloriesToday > calorieGoal ? 'var(--danger)' : 'var(--text-color)',
                transition: 'width 0.4s ease'
              }} 
            />
          </div>
        </div>

        <div className="white-surface" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '14px', fontWeight: 600 }}>
            <span>Protein</span>
            <span>{totalProteinToday} / {proteinGoal} g</span>
          </div>
          <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-color)', borderRadius: '4px', overflow: 'hidden' }}>
            <div 
              style={{ 
                width: `${Math.min((totalProteinToday / (proteinGoal || 1)) * 100, 100)}%`, 
                height: '100%', 
                backgroundColor: 'var(--accent-color)',
                transition: 'width 0.4s ease'
              }} 
            />
          </div>
        </div>
      </div>

      {/* Today's Logged Activity List */}
      <div className="card">
        <div className="card-title">
          <span>Activity Logged Today</span>
          <span style={{ fontSize: '11px', opacity: 0.6, fontWeight: 'normal' }}>{todayStr}</span>
        </div>
        
        <div className="white-surface" style={{ padding: '8px 16px', marginBottom: 0 }}>
          {todayActivities && todayActivities.length > 0 ? (
            todayActivities.map((act, idx) => (
              <div key={idx} className="quick-log-row">
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 700, fontSize: '13px' }}>{act.title}</span>
                  <span style={{ fontSize: '11px', opacity: 0.6 }}>{act.type}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', fontSize: '13px', fontWeight: 600 }}>
                  {act.meta}
                </div>
              </div>
            ))
          ) : (
            <p style={{ textAlign: 'center', padding: '16px 0', fontSize: '13px', opacity: 0.6 }}>
              No activities logged today yet. Keep active!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
