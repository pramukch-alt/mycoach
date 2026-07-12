import React, { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { type ExerciseMaster, type WorkoutLog } from '../types';
import { Search, Plus, Trash2, Calendar, Dumbbell } from 'lucide-react';

export const LiftTab: React.FC = () => {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [activeDate, setActiveDate] = useState(todayStr);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<ExerciseMaster | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load all master exercises once
  const [exercisesList, setExercisesList] = useState<ExerciseMaster[]>([]);
  useEffect(() => {
    db.exercises.toArray().then(data => {
      // Sort exercises alphabetically
      const sorted = data.sort((a, b) => a.exerciseName.localeCompare(b.exerciseName));
      setExercisesList(sorted);
    });
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter exercises based on query
  const filteredExercises = searchQuery.trim() === ''
    ? exercisesList.slice(0, 30) // Show first 30 default if empty
    : exercisesList.filter(ex => 
        ex.exerciseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.primaryTarget.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.equipment.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 50);

  // Live query logged sets for selected exercise on the active date
  const loggedSets = useLiveQuery(async () => {
    if (!selectedExercise) return [];
    const logs = await db.workoutLogs
      .where('[date+exerciseId]')
      .equals([activeDate, selectedExercise.exerciseId])
      .toArray();
    // Sort sets by setNumber
    return logs.sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0));
  }, [selectedExercise, activeDate]);

  // Fetch previous session sets for smart defaults if needed
  const getSmartDefaults = async (setIndex: number): Promise<{ weight: number; reps: number; rpe: number }> => {
    if (!selectedExercise) return { weight: 20, reps: 10, rpe: 8 };

    // 1. If there's a previous set logged TODAY, copy from that set
    if (loggedSets && loggedSets.length > 0) {
      const prevSet = loggedSets[loggedSets.length - 1];
      return {
        weight: prevSet.weight || 20,
        reps: prevSet.reps || 10,
        rpe: prevSet.rpe || 8
      };
    }

    // 2. Query historical logs for this exercise prior to activeDate
    try {
      const previousLogs = await db.workoutLogs
        .where('exerciseId')
        .equals(selectedExercise.exerciseId)
        .toArray();
      
      const pastLogsFiltered = previousLogs.filter(log => log.date < activeDate);
      
      if (pastLogsFiltered.length > 0) {
        // Group by date to find the most recent session date
        const dates = pastLogsFiltered.map(log => log.date);
        const mostRecentDate = dates.reduce((max, d) => d > max ? d : max, dates[0]);
        const lastSessionSets = pastLogsFiltered
          .filter(log => log.date === mostRecentDate)
          .sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0));

        if (lastSessionSets.length > 0) {
          // Try to match corresponding set index
          const matchingSet = lastSessionSets[Math.min(setIndex, lastSessionSets.length - 1)];
          return {
            weight: matchingSet.weight || 20,
            reps: matchingSet.reps || 10,
            rpe: matchingSet.rpe || 8
          };
        }
      }
    } catch (err) {
      console.error('Error fetching smart defaults:', err);
    }

    // Fallback default
    return { weight: 20, reps: 10, rpe: 8 };
  };

  const handleAddSet = async () => {
    if (!selectedExercise) return;
    
    const nextSetNumber = (loggedSets?.length || 0) + 1;
    const defaults = await getSmartDefaults(nextSetNumber - 1);

    const newSet: WorkoutLog = {
      date: activeDate,
      exerciseId: selectedExercise.exerciseId,
      exerciseName: selectedExercise.exerciseName,
      type: 'weight',
      setNumber: nextSetNumber,
      weight: defaults.weight,
      reps: defaults.reps,
      rpe: defaults.rpe,
      completed: false
    };

    await db.workoutLogs.add(newSet);
  };

  const handleUpdateSet = async (id: number, fields: Partial<WorkoutLog>) => {
    await db.workoutLogs.update(id, fields);
  };

  const handleDeleteSet = async (id: number) => {
    await db.workoutLogs.delete(id);
    
    // Re-index remaining sets sequentially
    if (selectedExercise) {
      const remaining = await db.workoutLogs
        .where('[date+exerciseId]')
        .equals([activeDate, selectedExercise.exerciseId])
        .toArray();
        
      const sorted = remaining.sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0));
      for (let i = 0; i < sorted.length; i++) {
        await db.workoutLogs.update(sorted[i].id!, { setNumber: i + 1 });
      }
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Exercise Selector Card */}
      <div className="card">
        <div className="card-title">
          <span>Track Lift Training</span>
        </div>

        {/* Date Selector Row */}
        <div className="form-group">
          <label className="form-label">Workout Date</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              type="date"
              className="input-control"
              value={activeDate}
              onChange={e => setActiveDate(e.target.value)}
              style={{ paddingRight: '36px' }}
            />
            <Calendar size={16} style={{ position: 'absolute', right: '12px', opacity: 0.5, pointerEvents: 'none' }} />
          </div>
        </div>

        {/* Searchable Exercise Dropdown */}
        <div className="form-group" ref={dropdownRef}>
          <label className="form-label">Search Exercise</label>
          <div className="dropdown-container">
            <div className="dropdown-input-wrapper">
              <input
                type="text"
                className="input-control"
                placeholder="Search Bench Press, Squat..."
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onFocus={() => setIsDropdownOpen(true)}
                style={{ paddingRight: '36px' }}
              />
              <Search size={16} />
            </div>

            {isDropdownOpen && (
              <div className="dropdown-menu">
                {filteredExercises.length > 0 ? (
                  filteredExercises.map(ex => (
                    <div
                      key={ex.exerciseId}
                      className="dropdown-item"
                      onClick={() => {
                        setSelectedExercise(ex);
                        setSearchQuery('');
                        setIsDropdownOpen(false);
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{ex.exerciseName}</span>
                      <span className="dropdown-item-meta">
                        {ex.primaryTarget} • {ex.equipment} • {ex.mechanics}
                      </span>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '12px 16px', fontSize: '13px', opacity: 0.6 }}>
                    No matching exercises found
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Selected Exercise & Active Logger Panel */}
      {selectedExercise ? (
        <div className="card animate-fade-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Dumbbell size={18} style={{ color: 'var(--accent-color)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 800 }}>{selectedExercise.exerciseName}</h3>
          </div>
          <p style={{ fontSize: '11px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '14px' }}>
            Target: {selectedExercise.primaryTarget} | Equip: {selectedExercise.equipment} | Mech: {selectedExercise.mechanics}
          </p>

          <div className="white-surface" style={{ padding: '8px 12px', marginBottom: '12px' }}>
            {/* Headers for Set Logger */}
            <div style={{ display: 'grid', gridTemplateColumns: '32px 1fr 1fr 1fr 32px', gap: '8px', alignItems: 'center', paddingBottom: '6px', borderBottom: '1px solid var(--border-color)', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', opacity: 0.7 }}>
              <span style={{ textAlign: 'center' }}>Set</span>
              <span>Weight (kg)</span>
              <span>Reps</span>
              <span>RPE (1-10)</span>
              <span style={{ textAlign: 'center' }}>Done</span>
            </div>

            {/* Set Rows */}
            {loggedSets && loggedSets.length > 0 ? (
              loggedSets.map((set) => (
                <div key={set.id} className="set-logger-row">
                  {/* Set Number */}
                  <span className="set-number">{set.setNumber}</span>

                  {/* Weight Input */}
                  <input
                    type="number"
                    step="0.5"
                    inputMode="decimal"
                    className="input-control"
                    style={{ padding: '6px 8px', fontSize: '13px', textAlign: 'center' }}
                    value={set.weight ?? ''}
                    onChange={e => handleUpdateSet(set.id!, { weight: parseFloat(e.target.value) || 0 })}
                  />

                  {/* Reps Input */}
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input-control"
                    style={{ padding: '6px 8px', fontSize: '13px', textAlign: 'center' }}
                    value={set.reps ?? ''}
                    onChange={e => handleUpdateSet(set.id!, { reps: parseInt(e.target.value) || 0 })}
                  />

                  {/* RPE Input */}
                  <input
                    type="number"
                    min="1"
                    max="10"
                    inputMode="numeric"
                    className="input-control"
                    style={{ padding: '6px 8px', fontSize: '13px', textAlign: 'center' }}
                    value={set.rpe ?? ''}
                    onChange={e => handleUpdateSet(set.id!, { rpe: parseInt(e.target.value) || 0 })}
                    placeholder="1-10"
                  />

                  {/* Complete Checkbox & Delete */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                    <input
                      type="checkbox"
                      className="set-completed-checkbox"
                      checked={set.completed || false}
                      onChange={e => handleUpdateSet(set.id!, { completed: e.target.checked })}
                    />
                    <button 
                      className="btn-icon-delete"
                      onClick={() => handleDeleteSet(set.id!)}
                      style={{ padding: '4px' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ textAlign: 'center', padding: '24px 0', fontSize: '13px', opacity: 0.6 }}>
                No sets logged today yet.
              </p>
            )}
          </div>

          <button className="btn-primary" onClick={handleAddSet}>
            <Plus size={18} />
            <span>Add Set</span>
          </button>
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px', opacity: 0.6 }}>
          <Dumbbell size={32} style={{ margin: '0 auto 10px', color: 'var(--accent-color)' }} />
          <p style={{ fontSize: '14px', fontWeight: 600 }}>Please search and select an exercise to begin logging sets</p>
        </div>
      )}
    </div>
  );
};
