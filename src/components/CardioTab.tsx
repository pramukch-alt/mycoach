import React, { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { type CardioMaster, type WorkoutLog } from '../types';
import { Search, Calendar, Heart, Hourglass, Route, Zap, Plus, Trash2 } from 'lucide-react';

export const CardioTab: React.FC = () => {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [activeDate, setActiveDate] = useState(todayStr);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCardio, setSelectedCardio] = useState<CardioMaster | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Form Fields
  const [isDistanceLayout, setIsDistanceLayout] = useState(true);
  const [duration, setDuration] = useState('');
  const [distance, setDistance] = useState('');
  const [avgHr, setAvgHr] = useState('');
  const [pace, setPace] = useState('');
  const [speed, setSpeed] = useState('');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState('');
  const [notes, setNotes] = useState('');

  // Load all cardio exercises
  const [cardioList, setCardioList] = useState<CardioMaster[]>([]);
  useEffect(() => {
    db.cardio.toArray().then(data => {
      const sorted = data.sort((a, b) => a.exerciseName.localeCompare(b.exerciseName));
      setCardioList(sorted);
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

  // Set default layout based on exercise selection
  useEffect(() => {
    if (selectedCardio) {
      const name = selectedCardio.exerciseName.toLowerCase();
      // Distance-based cardio exercises
      const distanceBasedKeywords = ['running', 'jogging', 'sprinting', 'cycling', 'rowing', 'elliptical', 'swimming'];
      const isDistance = distanceBasedKeywords.some(keyword => name.includes(keyword));
      setIsDistanceLayout(isDistance);
      
      // Clear form inputs when exercise changes
      setDuration('');
      setDistance('');
      setAvgHr('');
      setPace('');
      setSpeed('');
      setReps('');
      setRpe('');
      setNotes('');
    }
  }, [selectedCardio]);

  // Reactive calculation of Speed and Pace
  useEffect(() => {
    if (isDistanceLayout) {
      const durMin = parseFloat(duration);
      const distKm = parseFloat(distance);

      if (!isNaN(durMin) && !isNaN(distKm) && durMin > 0 && distKm > 0) {
        // Calculate Speed = Distance / (Duration / 60)
        const calcSpeed = (distKm / (durMin / 60)).toFixed(1);
        setSpeed(calcSpeed);

        // Calculate Pace = Duration / Distance (minutes per km)
        const totalMinutesDecimal = durMin / distKm;
        const mins = Math.floor(totalMinutesDecimal);
        const secs = Math.round((totalMinutesDecimal - mins) * 60);
        const formattedPace = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        setPace(formattedPace);
      } else {
        setSpeed('');
        setPace('');
      }
    }
  }, [duration, distance, isDistanceLayout]);

  // Search filter
  const filteredCardio = searchQuery.trim() === ''
    ? cardioList
    : cardioList.filter(c => c.exerciseName.toLowerCase().includes(searchQuery.toLowerCase()));

  // Live query logged cardio workouts for activeDate
  const todayCardioLogs = useLiveQuery(() => 
    db.workoutLogs
      .where('date')
      .equals(activeDate)
      .and(log => log.type === 'cardio')
      .toArray()
  , [activeDate]);

  const handleLogCardio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCardio) return;

    const log: WorkoutLog = {
      date: activeDate,
      exerciseId: selectedCardio.exerciseId,
      exerciseName: selectedCardio.exerciseName,
      type: 'cardio',
      duration: duration ? parseFloat(duration) : undefined,
      avgHr: avgHr ? parseInt(avgHr) : undefined,
      rpe: rpe ? parseInt(rpe) : undefined,
      notes: notes || undefined
    };

    if (isDistanceLayout) {
      log.distance = distance ? parseFloat(distance) : undefined;
      log.pace = pace || undefined;
      log.speed = speed ? parseFloat(speed) : undefined;
    } else {
      log.reps = reps ? parseInt(reps) : undefined;
    }

    try {
      await db.workoutLogs.add(log);
      
      // Reset inputs
      setDuration('');
      setDistance('');
      setAvgHr('');
      setPace('');
      setSpeed('');
      setReps('');
      setRpe('');
      setNotes('');
    } catch (err) {
      console.error('Error logging cardio:', err);
    }
  };

  const handleDeleteCardio = async (id: number) => {
    if (confirm('Are you sure you want to delete this cardio log?')) {
      await db.workoutLogs.delete(id);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Cardio Selector & Logger Form */}
      <div className="card">
        <div className="card-title">
          <span>Track Cardio Session</span>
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

        {/* Searchable Dropdown */}
        <div className="form-group" ref={dropdownRef}>
          <label className="form-label">Search Cardio Exercise</label>
          <div className="dropdown-container">
            <div className="dropdown-input-wrapper">
              <input
                type="text"
                className="input-control"
                placeholder="Search Running, Jump Rope..."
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
                {filteredCardio.length > 0 ? (
                  filteredCardio.map(c => (
                    <div
                      key={c.exerciseId}
                      className="dropdown-item"
                      onClick={() => {
                        setSelectedCardio(c);
                        setSearchQuery('');
                        setIsDropdownOpen(false);
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{c.exerciseName}</span>
                      <span className="dropdown-item-meta">
                        {c.equipment} ({c.movementType})
                      </span>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '12px 16px', fontSize: '13px', opacity: 0.6 }}>
                    No matching cardio exercises found
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Selected Exercise & Fields */}
      {selectedCardio ? (
        <form onSubmit={handleLogCardio} className="card animate-fade-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Zap size={18} style={{ color: 'var(--accent-color)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 800 }}>{selectedCardio.exerciseName}</h3>
          </div>
          <p style={{ fontSize: '11px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '14px' }}>
            Equipment: {selectedCardio.equipment} | Type: {selectedCardio.movementType}
          </p>

          {/* Segmented Layout Toggle Switch */}
          <div className="toggle-switch-container">
            <button
              type="button"
              className={`toggle-switch-btn ${isDistanceLayout ? 'active' : ''}`}
              onClick={() => setIsDistanceLayout(true)}
            >
              Distance Focus
            </button>
            <button
              type="button"
              className={`toggle-switch-btn ${!isDistanceLayout ? 'active' : ''}`}
              onClick={() => setIsDistanceLayout(false)}
            >
              Time/Rep Focus
            </button>
          </div>

          <div className="white-surface">
            {isDistanceLayout ? (
              /* Distance-based Layout fields */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Hourglass size={12} /> Duration (min)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      inputMode="decimal"
                      placeholder="e.g. 30"
                      className="input-control"
                      value={duration}
                      onChange={e => setDuration(e.target.value)}
                      required
                    />
                  </div>
                  
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Route size={12} /> Distance (km)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="e.g. 5.2"
                      className="input-control"
                      value={distance}
                      onChange={e => setDistance(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Speed (km/h)</label>
                    <input
                      type="number"
                      step="0.1"
                      inputMode="decimal"
                      placeholder="Auto"
                      className="input-control"
                      value={speed}
                      onChange={e => setSpeed(e.target.value)}
                    />
                  </div>
                  
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Pace (MM:SS / km)</label>
                    <input
                      type="text"
                      placeholder="Auto"
                      className="input-control"
                      value={pace}
                      onChange={e => setPace(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Time/Reps-based Layout fields */
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Hourglass size={12} /> Duration (min)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    inputMode="decimal"
                    placeholder="e.g. 15"
                    className="input-control"
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    required
                  />
                </div>
                
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Reps / Counts</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="e.g. 500"
                    className="input-control"
                    value={reps}
                    onChange={e => setReps(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Common fields (Avg HR, RPE, Notes) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Heart size={12} /> Avg HR (bpm)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="e.g. 145"
                  className="input-control"
                  value={avgHr}
                  onChange={e => setAvgHr(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">RPE (1 - 10)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  inputMode="numeric"
                  placeholder="Rate intensity"
                  className="input-control"
                  value={rpe}
                  onChange={e => setRpe(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '12px', marginBottom: 0 }}>
              <label className="form-label">Notes</label>
              <input
                type="text"
                placeholder="e.g. felt strong, windy outdoor"
                className="input-control"
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn-primary">
            <Plus size={18} />
            <span>Log Cardio Session</span>
          </button>
        </form>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px', opacity: 0.6 }}>
          <Zap size={32} style={{ margin: '0 auto 10px', color: 'var(--accent-color)' }} />
          <p style={{ fontSize: '14px', fontWeight: 600 }}>Please search and select a cardio exercise to start tracking</p>
        </div>
      )}

      {/* Today's Cardio Logs List */}
      <div className="card">
        <div className="card-title">
          <span>Cardio Logged Today</span>
        </div>
        
        <div className="history-table-container">
          <table className="history-table">
            <thead>
              <tr>
                <th>Exercise</th>
                <th>Details</th>
                <th>HR/RPE</th>
                <th style={{ width: '40px' }}></th>
              </tr>
            </thead>
            <tbody>
              {todayCardioLogs && todayCardioLogs.length > 0 ? (
                todayCardioLogs.map(log => (
                  <tr key={log.id}>
                    <td style={{ fontWeight: 700 }}>{log.exerciseName}</td>
                    <td style={{ fontSize: '12px' }}>
                      {log.distance ? `${log.distance} km in ` : ''}
                      {log.duration} min
                      {log.speed ? ` @ ${log.speed} km/h` : ''}
                      {log.pace ? ` (${log.pace}/km)` : ''}
                      {log.reps ? ` • ${log.reps} reps` : ''}
                    </td>
                    <td style={{ opacity: 0.8, fontSize: '12px' }}>
                      {log.avgHr ? `${log.avgHr} bpm` : ''}
                      {log.avgHr && log.rpe ? ' | ' : ''}
                      {log.rpe ? `RPE: ${log.rpe}` : ''}
                      {!log.avgHr && !log.rpe ? '-' : ''}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        className="btn-icon-delete"
                        onClick={() => handleDeleteCardio(log.id!)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '16px', opacity: 0.6 }}>
                    No cardio logged today.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
