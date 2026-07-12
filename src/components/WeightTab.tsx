import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

import { Calendar, Tag, Trash2, TrendingUp, Plus } from 'lucide-react';

export const WeightTab: React.FC = () => {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [weightInput, setWeightInput] = useState('');
  const [dateInput, setDateInput] = useState(todayStr);
  const [notesInput, setNotesInput] = useState('');
  const [activePoint, setActivePoint] = useState<number | null>(null);

  // Live queries
  const weightLogs = useLiveQuery(() => 
    db.weightLogs.orderBy('date').toArray()
  );

  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const weightVal = parseFloat(weightInput);
    if (isNaN(weightVal) || weightVal <= 0) return;

    try {
      // Find if we already have an entry for this date
      const existing = await db.weightLogs.where('date').equals(dateInput).first();
      if (existing) {
        await db.weightLogs.update(existing.id!, {
          weight: weightVal,
          notes: notesInput
        });
      } else {
        await db.weightLogs.add({
          date: dateInput,
          weight: weightVal,
          notes: notesInput
        });
      }
      
      // Reset inputs
      setWeightInput('');
      setNotesInput('');
    } catch (err) {
      console.error('Error logging weight:', err);
    }
  };

  const handleDeleteWeight = async (id: number) => {
    if (confirm('Are you sure you want to delete this weight log?')) {
      await db.weightLogs.delete(id);
    }
  };

  // Custom SVG Chart Rendering Logic
  const renderChart = () => {
    if (!weightLogs || weightLogs.length === 0) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', opacity: 0.6, fontSize: '13px' }}>
          <TrendingUp size={24} style={{ marginBottom: '6px' }} />
          <span>Log your weight to view trend chart</span>
        </div>
      );
    }

    // Limit to last 7 entries for better visual display on mobile
    const chartData = weightLogs.slice(-7);
    
    const svgWidth = 380;
    const svgHeight = 140;
    const padding = { top: 15, bottom: 20, left: 35, right: 15 };

    const weights = chartData.map(d => d.weight);
    const minW = Math.min(...weights) - 1;
    const maxW = Math.max(...weights) + 1;
    const yRange = maxW - minW || 1;

    // Helper to calculate X and Y coordinates
    const getX = (index: number) => {
      if (chartData.length <= 1) return svgWidth / 2;
      return padding.left + (index / (chartData.length - 1)) * (svgWidth - padding.left - padding.right);
    };

    const getY = (w: number) => {
      const scale = (w - minW) / yRange;
      return svgHeight - padding.bottom - scale * (svgHeight - padding.top - padding.bottom);
    };

    // Construct path line
    let linePath = '';
    let areaPath = '';
    
    if (chartData.length > 0) {
      const firstX = getX(0);
      const firstY = getY(chartData[0].weight);
      linePath = `M ${firstX} ${firstY}`;
      areaPath = `M ${firstX} ${svgHeight - padding.bottom} L ${firstX} ${firstY}`;

      for (let i = 1; i < chartData.length; i++) {
        const nextX = getX(i);
        const nextY = getY(chartData[i].weight);
        linePath += ` L ${nextX} ${nextY}`;
        areaPath += ` L ${nextX} ${nextY}`;
      }
      
      const lastX = getX(chartData.length - 1);
      areaPath += ` L ${lastX} ${svgHeight - padding.bottom} Z`;
    }

    // Draw horizontal grid lines
    const gridLines = [];
    const step = yRange / 3;
    for (let i = 0; i <= 3; i++) {
      const val = minW + i * step;
      const y = getY(val);
      gridLines.push(
        <g key={i}>
          <line 
            x1={padding.left} 
            y1={y} 
            x2={svgWidth - padding.right} 
            y2={y} 
            stroke="var(--border-color)" 
            strokeWidth="1" 
            strokeDasharray="4 4" 
          />
          <text 
            x={padding.left - 8} 
            y={y + 4} 
            fontSize="9" 
            fill="var(--text-color)" 
            opacity="0.6" 
            textAnchor="end"
          >
            {val.toFixed(0)}
          </text>
        </g>
      );
    }

    return (
      <svg width="100%" height="100%" viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-color)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--accent-color)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {gridLines}

        {/* Filled Area */}
        {chartData.length > 1 && (
          <path d={areaPath} fill="url(#chartGradient)" />
        )}

        {/* Path Line */}
        {chartData.length > 1 && (
          <path 
            d={linePath} 
            fill="none" 
            stroke="var(--accent-color)" 
            strokeWidth="3" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
        )}

        {/* Interactive Data Points */}
        {chartData.map((d, idx) => {
          const cx = getX(idx);
          const cy = getY(d.weight);
          const formattedDate = new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          const isActive = activePoint === idx;

          return (
            <g key={idx}>
              <circle 
                cx={cx} 
                cy={cy} 
                r={isActive ? "6" : "4"} 
                fill={isActive ? "var(--text-color)" : "var(--white)"} 
                stroke="var(--accent-color)" 
                strokeWidth="2.5" 
                style={{ cursor: 'pointer', transition: 'var(--transition)' }}
                onMouseEnter={() => setActivePoint(idx)}
                onMouseLeave={() => setActivePoint(null)}
                onTouchStart={() => setActivePoint(idx)}
              />
              
              {/* Tooltip on active point */}
              {isActive && (
                <g>
                  <rect 
                    x={cx - 35} 
                    y={cy - 34} 
                    width="70" 
                    height="24" 
                    rx="6" 
                    fill="var(--text-color)" 
                  />
                  <text 
                    x={cx} 
                    y={cy - 18} 
                    fill="var(--white)" 
                    fontSize="10" 
                    fontWeight="700" 
                    textAnchor="middle"
                  >
                    {d.weight} kg
                  </text>
                </g>
              )}

              {/* X Axis Labels */}
              {idx === 0 || idx === chartData.length - 1 || chartData.length < 5 ? (
                <text 
                  x={cx} 
                  y={svgHeight - 4} 
                  fontSize="9" 
                  fill="var(--text-color)" 
                  opacity="0.6" 
                  textAnchor="middle"
                >
                  {formattedDate}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="animate-fade-in">
      {/* Weight Input Logger Card */}
      <div className="card">
        <div className="card-title">
          <span>Log Body Weight</span>
        </div>
        
        <form onSubmit={handleAddWeight}>
          <div className="form-group">
            <div className="input-row">
              <div style={{ flex: 1 }}>
                <label className="form-label">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="e.g. 74.5"
                  className="input-control"
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  required
                />
              </div>
              
              <div style={{ flex: 1.2 }}>
                <label className="form-label">Date</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type="date"
                    className="input-control"
                    value={dateInput}
                    onChange={e => setDateInput(e.target.value)}
                    required
                    style={{ paddingRight: '36px' }}
                  />
                  <Calendar size={16} style={{ position: 'absolute', right: '12px', opacity: 0.5, pointerEvents: 'none' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notes (Optional)</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="e.g. morning weight, fasted"
                className="input-control"
                value={notesInput}
                onChange={e => setNotesInput(e.target.value)}
                style={{ paddingRight: '36px' }}
              />
              <Tag size={16} style={{ position: 'absolute', right: '12px', opacity: 0.5, pointerEvents: 'none' }} />
            </div>
          </div>

          <button type="submit" className="btn-primary">
            <Plus size={18} />
            <span>Save Weight Log</span>
          </button>
        </form>
      </div>

      {/* Custom Vector Line Chart Card */}
      <div className="card">
        <div className="card-title">
          <span>Weight Trend (Last 7 Logs)</span>
        </div>
        <div className="chart-container">
          {renderChart()}
        </div>
      </div>

      {/* History Log Table */}
      <div className="card">
        <div className="card-title">
          <span>Weight History</span>
        </div>
        
        <div className="history-table-container">
          <table className="history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Weight (kg)</th>
                <th>Notes</th>
                <th style={{ width: '40px', textAlign: 'center' }}></th>
              </tr>
            </thead>
            <tbody>
              {weightLogs && weightLogs.length > 0 ? (
                // Show latest entries first in table
                [...weightLogs].reverse().map(log => (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{log.date}</td>
                    <td style={{ fontWeight: 700 }}>{log.weight} kg</td>
                    <td style={{ opacity: 0.8, fontSize: '12px' }}>{log.notes || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        className="btn-icon-delete"
                        onClick={() => handleDeleteWeight(log.id!)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '16px', opacity: 0.6 }}>
                    No weight records logged yet.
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
