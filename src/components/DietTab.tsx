import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { type MealLog, type FoodItem } from '../types';
import { Plus, Trash2, Calendar, Edit3, Apple } from 'lucide-react';

export const DietTab: React.FC = () => {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [activeDate, setActiveDate] = useState(todayStr);

  // Live query meal logs for activeDate
  const mealsList = useLiveQuery(() => 
    db.nutritionLogs.where('date').equals(activeDate).toArray()
  , [activeDate]);

  const handleAddMeal = async () => {
    const mealCount = mealsList?.length || 0;
    const defaultMealNames = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Post-Workout'];
    const nextName = defaultMealNames[mealCount] || `Meal ${mealCount + 1}`;

    const newMeal: MealLog = {
      date: activeDate,
      mealName: nextName,
      items: [
        { id: Math.random().toString(36).substr(2, 9), name: '', calories: 0, protein: 0 }
      ]
    };

    try {
      await db.nutritionLogs.add(newMeal);
    } catch (err) {
      console.error('Error adding meal container:', err);
    }
  };

  const handleDeleteMeal = async (id: number) => {
    if (confirm('Are you sure you want to delete this entire meal container?')) {
      await db.nutritionLogs.delete(id);
    }
  };

  const handleUpdateMealName = async (id: number, newName: string) => {
    await db.nutritionLogs.update(id, { mealName: newName });
  };

  const handleUpdateFoodItem = async (
    mealId: number,
    foodItemId: string,
    field: keyof FoodItem,
    value: any
  ) => {
    if (!mealsList) return;
    const meal = mealsList.find(m => m.id === mealId);
    if (!meal) return;

    const updatedItems = meal.items.map(item => {
      if (item.id === foodItemId) {
        if (field === 'calories') {
          return { ...item, [field]: parseInt(value) || 0 };
        }
        if (field === 'protein') {
          return { ...item, [field]: parseFloat(value) || 0 };
        }
        return { ...item, [field]: value };
      }
      return item;
    });

    await db.nutritionLogs.update(mealId, { items: updatedItems });
  };

  const handleAddFoodItem = async (mealId: number) => {
    if (!mealsList) return;
    const meal = mealsList.find(m => m.id === mealId);
    if (!meal) return;

    const newItem: FoodItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: '',
      calories: 0,
      protein: 0
    };

    await db.nutritionLogs.update(mealId, {
      items: [...meal.items, newItem]
    });
  };

  const handleDeleteFoodItem = async (mealId: number, foodItemId: string) => {
    if (!mealsList) return;
    const meal = mealsList.find(m => m.id === mealId);
    if (!meal) return;

    const filtered = meal.items.filter(item => item.id !== foodItemId);
    await db.nutritionLogs.update(mealId, { items: filtered });
  };

  // Calculations for total daily nutrients
  let dailyCalories = 0;
  let dailyProtein = 0;
  
  if (mealsList) {
    mealsList.forEach(meal => {
      meal.items.forEach(item => {
        dailyCalories += Number(item.calories) || 0;
        dailyProtein += Number(item.protein) || 0;
      });
    });
  }

  return (
    <div className="animate-fade-in">
      {/* Date Selector Card */}
      <div className="card">
        <div className="card-title">
          <span>Track Daily Nutrition</span>
        </div>

        <div className="form-group" style={{ margin: 0 }}>
          <label className="form-label">Nutrition Date</label>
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
      </div>

      {/* Daily Nutrients Floating Subtotal Card */}
      {mealsList && mealsList.length > 0 && (
        <div className="stats-grid animate-fade-in" style={{ marginBottom: '16px' }}>
          <div className="stat-box" style={{ backgroundColor: 'var(--accent-light)', border: '1px solid rgba(124, 172, 192, 0.3)' }}>
            <div className="stat-val" style={{ color: 'var(--text-color)' }}>{dailyCalories}</div>
            <div className="stat-lbl" style={{ color: 'var(--text-color)' }}>Total Calories (kcal)</div>
          </div>
          <div className="stat-box" style={{ backgroundColor: 'var(--accent-light)', border: '1px solid rgba(124, 172, 192, 0.3)' }}>
            <div className="stat-val" style={{ color: 'var(--text-color)' }}>{dailyProtein.toFixed(1)}</div>
            <div className="stat-lbl" style={{ color: 'var(--text-color)' }}>Total Protein (g)</div>
          </div>
        </div>
      )}

      {/* Meal Containers */}
      {mealsList && mealsList.length > 0 ? (
        mealsList.map(meal => {
          // Calculate subtotals for this specific meal
          const mealCal = meal.items.reduce((sum, i) => sum + (Number(i.calories) || 0), 0);
          const mealProt = meal.items.reduce((sum, i) => sum + (Number(i.protein) || 0), 0);

          return (
            <div key={meal.id} className="meal-container animate-fade-in">
              <div className="meal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Edit3 size={14} style={{ opacity: 0.5 }} />
                  <input
                    type="text"
                    className="meal-title-input"
                    value={meal.mealName}
                    onChange={e => handleUpdateMealName(meal.id!, e.target.value)}
                  />
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="meal-subtotal">
                    <span>{mealCal} kcal</span>
                    <span>•</span>
                    <span>{mealProt.toFixed(1)}g Pro</span>
                  </span>
                  
                  <button 
                    className="btn-icon-delete"
                    onClick={() => handleDeleteMeal(meal.id!)}
                    style={{ padding: '2px' }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Food Items List */}
              <div className="white-surface" style={{ padding: '10px 12px', marginBottom: '8px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 65px 55px 30px', gap: '8px', marginBottom: '6px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', opacity: 0.6 }}>
                  <span>Food Item</span>
                  <span style={{ textAlign: 'center' }}>Cals (kcal)</span>
                  <span style={{ textAlign: 'center' }}>Pro (g)</span>
                  <span style={{ width: '22px' }}></span>
                </div>

                {meal.items.map(item => (
                  <div key={item.id} className="food-row">
                    {/* Food Name */}
                    <input
                      type="text"
                      className="food-input"
                      placeholder="e.g. Eggs, Chicken..."
                      value={item.name}
                      onChange={e => handleUpdateFoodItem(meal.id!, item.id, 'name', e.target.value)}
                    />

                    {/* Calories Input */}
                    <input
                      type="number"
                      inputMode="numeric"
                      className="food-input"
                      style={{ textAlign: 'center', padding: '8px 4px' }}
                      placeholder="0"
                      value={item.calories || ''}
                      onChange={e => handleUpdateFoodItem(meal.id!, item.id, 'calories', e.target.value)}
                    />

                    {/* Protein Input */}
                    <input
                      type="number"
                      step="0.1"
                      inputMode="decimal"
                      className="food-input"
                      style={{ textAlign: 'center', padding: '8px 4px' }}
                      placeholder="0"
                      value={item.protein || ''}
                      onChange={e => handleUpdateFoodItem(meal.id!, item.id, 'protein', e.target.value)}
                    />

                    {/* Delete Item */}
                    <button 
                      className="btn-icon-delete"
                      onClick={() => handleDeleteFoodItem(meal.id!, item.id)}
                      style={{ display: 'flex', justifyContent: 'center' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <button className="btn-add-food" onClick={() => handleAddFoodItem(meal.id!)}>
                <Plus size={14} />
                <span>Add Food Item</span>
              </button>
            </div>
          );
        })
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px', opacity: 0.6 }}>
          <Apple size={32} style={{ margin: '0 auto 10px', color: 'var(--accent-color)' }} />
          <p style={{ fontSize: '14px', fontWeight: 600 }}>No meals created for this date.</p>
          <p style={{ fontSize: '12px', marginTop: '4px' }}>Click "+ Add Meal" below to start tracking your food</p>
        </div>
      )}

      {/* Add Meal Container Button */}
      <button className="btn-primary" onClick={handleAddMeal}>
        <Plus size={18} />
        <span>Add Meal Container</span>
      </button>
    </div>
  );
};
