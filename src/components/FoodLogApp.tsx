import React, { useState, useEffect } from 'react';
import { Calendar, Search, Plus, Trash2, Edit2, Check, X, User, LogOut } from 'lucide-react';

interface FoodEntry {
    id: string;
    foodName: string;
    meal: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    amount: number;
    unit: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    timestamp: string;
}

interface FoodSearchResult {
    fdcId: number;
    description: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

const FoodLogApp = () => {
    const [username, setUsername] = useState('');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [inputUsername, setInputUsername] = useState('');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [entries, setEntries] = useState<FoodEntry[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<FoodSearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [selectedMeal, setSelectedMeal] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');
    const [amount, setAmount] = useState('');
    const [unit, setUnit] = useState('grams');
    const [editingEntry, setEditingEntry] = useState<string | null>(null);
    const [editCalories, setEditCalories] = useState('');

    // LocalStorage wrapper
    const storage = {
        get: (key: string) => {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : null;
        },
        set: (key: string, value: any) => {
            localStorage.setItem(key, JSON.stringify(value));
        },
        delete: (key: string) => {
            localStorage.removeItem(key);
        }
    };

    // Load user and entries on mount
    useEffect(() => {
        const savedUsername = storage.get('food-log-user');
        if (savedUsername) {
            setUsername(savedUsername);
            setIsLoggedIn(true);
        }
    }, []);

    // Load entries when user or date changes
    useEffect(() => {
        if (isLoggedIn && username) {
            loadEntries();
        }
    }, [isLoggedIn, username, selectedDate]);

    const loadEntries = () => {
        const key = `food-log-${username}-${selectedDate}`;
        const savedEntries = storage.get(key);
        if (savedEntries) {
            setEntries(savedEntries);
        } else {
            setEntries([]);
        }
    };

    const saveEntries = (newEntries: FoodEntry[]) => {
        const key = `food-log-${username}-${selectedDate}`;
        storage.set(key, newEntries);
        setEntries(newEntries);
    };

    const handleLogin = () => {
        if (inputUsername.trim()) {
            const user = inputUsername.trim();
            setUsername(user);
            setIsLoggedIn(true);
            storage.set('food-log-user', user);
        }
    };

    const handleLogout = () => {
        setIsLoggedIn(false);
        setUsername('');
        setInputUsername('');
        storage.delete('food-log-user');
    };

    // REPLACE THIS FUNCTION WITH REAL USDA API CALL
    const searchFood = async (query: string) => {
        if (query.length < 2) {
            setSearchResults([]);
            return;
        }

        setIsSearching(true);

        /*
        // PRODUCTION: Use real USDA FoodData Central API
        try {
          const API_KEY = 'YOUR_API_KEY_HERE'; // Get free key at: https://fdc.nal.usda.gov/api-key-signup.html
          const response = await fetch(
            `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&pageSize=10&api_key=${API_KEY}`
          );
          const data = await response.json();

          const results: FoodSearchResult[] = data.foods.map((food: any) => {
            const nutrients = food.foodNutrients || [];
            const getNutrient = (nutrientId: number) => {
              const nutrient = nutrients.find((n: any) => n.nutrientId === nutrientId);
              return nutrient ? nutrient.value : 0;
            };

            return {
              fdcId: food.fdcId,
              description: food.description,
              calories: getNutrient(1008), // Energy
              protein: getNutrient(1003),  // Protein
              carbs: getNutrient(1005),    // Carbohydrate
              fat: getNutrient(1004),      // Total lipid (fat)
            };
          });

          setSearchResults(results);
        } catch (error) {
          console.error('Error fetching food data:', error);
        } finally {
          setIsSearching(false);
        }
        */

        // DEVELOPMENT: Mock data for testing
        const mockResults: FoodSearchResult[] = [
            { fdcId: 1, description: `${query} - Chicken Breast, grilled`, calories: 165, protein: 31, carbs: 0, fat: 3.6 },
            { fdcId: 2, description: `${query} - Brown Rice, cooked`, calories: 112, protein: 2.6, carbs: 24, fat: 0.9 },
            { fdcId: 3, description: `${query} - Broccoli, steamed`, calories: 34, protein: 2.8, carbs: 7, fat: 0.4 },
            { fdcId: 4, description: `${query} - Banana, medium`, calories: 89, protein: 1.1, carbs: 23, fat: 0.3 },
            { fdcId: 5, description: `${query} - Salmon, Atlantic`, calories: 208, protein: 20, carbs: 0, fat: 13 },
            { fdcId: 6, description: `${query} - Sweet Potato, baked`, calories: 90, protein: 2, carbs: 21, fat: 0.2 },
            { fdcId: 7, description: `${query} - Greek Yogurt, plain`, calories: 59, protein: 10, carbs: 3.6, fat: 0.4 },
            { fdcId: 8, description: `${query} - Almonds, raw`, calories: 579, protein: 21, carbs: 22, fat: 50 },
        ];

        setTimeout(() => {
            setSearchResults(mockResults);
            setIsSearching(false);
        }, 300);
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchQuery) {
                searchFood(searchQuery);
            } else {
                setSearchResults([]);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const addFoodEntry = (food: FoodSearchResult) => {
        if (!amount || parseFloat(amount) <= 0) {
            alert('Please enter a valid amount');
            return;
        }

        const amountNum = parseFloat(amount);
        const servingSize = 100; // Base nutrition is per 100g
        const multiplier = amountNum / servingSize;

        const newEntry: FoodEntry = {
            id: Date.now().toString(),
            foodName: food.description,
            meal: selectedMeal,
            amount: amountNum,
            unit,
            calories: Math.round(food.calories * multiplier),
            protein: Math.round(food.protein * multiplier * 10) / 10,
            carbs: Math.round(food.carbs * multiplier * 10) / 10,
            fat: Math.round(food.fat * multiplier * 10) / 10,
            timestamp: new Date().toISOString(),
        };

        const updatedEntries = [...entries, newEntry];
        saveEntries(updatedEntries);

        // Reset form
        setSearchQuery('');
        setAmount('');
        setSearchResults([]);
    };

    const deleteEntry = (id: string) => {
        const updatedEntries = entries.filter(e => e.id !== id);
        saveEntries(updatedEntries);
    };

    const startEditCalories = (entry: FoodEntry) => {
        setEditingEntry(entry.id);
        setEditCalories(entry.calories.toString());
    };

    const saveEditedCalories = (id: string) => {
        const updatedEntries = entries.map(e =>
            e.id === id ? { ...e, calories: parseInt(editCalories) || e.calories } : e
        );
        saveEntries(updatedEntries);
        setEditingEntry(null);
        setEditCalories('');
    };

    const cancelEdit = () => {
        setEditingEntry(null);
        setEditCalories('');
    };

    const getMealEntries = (meal: string) => {
        return entries.filter(e => e.meal === meal);
    };

    const getMealTotals = (meal: string) => {
        const mealEntries = getMealEntries(meal);
        return {
            calories: mealEntries.reduce((sum, e) => sum + e.calories, 0),
            protein: mealEntries.reduce((sum, e) => sum + e.protein, 0),
            carbs: mealEntries.reduce((sum, e) => sum + e.carbs, 0),
            fat: mealEntries.reduce((sum, e) => sum + e.fat, 0),
        };
    };

    const getDailyTotals = () => {
        return {
            calories: entries.reduce((sum, e) => sum + e.calories, 0),
            protein: Math.round(entries.reduce((sum, e) => sum + e.protein, 0) * 10) / 10,
            carbs: Math.round(entries.reduce((sum, e) => sum + e.carbs, 0) * 10) / 10,
            fat: Math.round(entries.reduce((sum, e) => sum + e.fat, 0) * 10) / 10,
        };
    };

    // Login Screen
    if (!isLoggedIn) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-teal-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full border-2 border-green-400">
                    <div className="text-center mb-8">
                        <div className="text-6xl mb-4">🥗</div>
                        <h1 className="text-3xl font-bold text-green-800 mb-2">Food Log</h1>
                        <p className="text-gray-600">Track your daily nutrition</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">
                                Enter your name:
                            </label>
                            <input
                                type="text"
                                value={inputUsername}
                                onChange={(e) => setInputUsername(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                                placeholder="Your name..."
                                className="w-full px-4 py-3 border-2 border-green-300 rounded-xl focus:outline-none focus:border-green-500 text-lg"
                            />
                        </div>

                        <button
                            onClick={handleLogin}
                            disabled={!inputUsername.trim()}
                            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Start Logging
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const dailyTotals = getDailyTotals();

    return (
        <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-teal-100 p-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border-2 border-green-400">
                    <div className="flex justify-between items-center flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-green-600 text-white p-3 rounded-full">
                                <User className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-green-800">Food Log</h1>
                                <p className="text-gray-600">{username}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-green-600" />
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="px-4 py-2 border-2 border-green-300 rounded-lg focus:outline-none focus:border-green-500"
                                />
                            </div>

                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition font-semibold"
                            >
                                <LogOut className="w-4 h-4" />
                                Logout
                            </button>
                        </div>
                    </div>
                </div>

                {/* Daily Summary */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border-2 border-green-400">
                    <h2 className="text-xl font-bold text-green-800 mb-4">Daily Totals</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-orange-100 to-orange-200 p-4 rounded-xl border-2 border-orange-300">
                            <p className="text-sm font-semibold text-orange-800">Calories</p>
                            <p className="text-3xl font-bold text-orange-900">{dailyTotals.calories}</p>
                        </div>
                        <div className="bg-gradient-to-br from-blue-100 to-blue-200 p-4 rounded-xl border-2 border-blue-300">
                            <p className="text-sm font-semibold text-blue-800">Protein</p>
                            <p className="text-3xl font-bold text-blue-900">{dailyTotals.protein}g</p>
                        </div>
                        <div className="bg-gradient-to-br from-yellow-100 to-yellow-200 p-4 rounded-xl border-2 border-yellow-300">
                            <p className="text-sm font-semibold text-yellow-800">Carbs</p>
                            <p className="text-3xl font-bold text-yellow-900">{dailyTotals.carbs}g</p>
                        </div>
                        <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-4 rounded-xl border-2 border-purple-300">
                            <p className="text-sm font-semibold text-purple-800">Fat</p>
                            <p className="text-3xl font-bold text-purple-900">{dailyTotals.fat}g</p>
                        </div>
                    </div>
                </div>

                {/* Add Food Form */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border-2 border-green-400">
                    <h2 className="text-xl font-bold text-green-800 mb-4 flex items-center gap-2">
                        <Plus className="w-6 h-6" />
                        Add Food
                    </h2>

                    <div className="space-y-4">
                        {/* Meal Selection */}
                        <div className="flex gap-2 flex-wrap">
                            {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((meal) => (
                                <button
                                    key={meal}
                                    onClick={() => setSelectedMeal(meal)}
                                    className={`px-4 py-2 rounded-lg font-semibold capitalize transition ${
                                        selectedMeal === meal
                                            ? 'bg-green-600 text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                                >
                                    {meal}
                                </button>
                            ))}
                        </div>

                        {/* Search Food */}
                        <div className="relative">
                            <div className="relative">
                                <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search for food..."
                                    className="w-full pl-10 pr-4 py-3 border-2 border-green-300 rounded-lg focus:outline-none focus:border-green-500"
                                />
                            </div>

                            {searchResults.length > 0 && (
                                <div className="absolute z-10 w-full mt-2 bg-white border-2 border-green-300 rounded-lg shadow-xl max-h-64 overflow-y-auto">
                                    {searchResults.map((food) => (
                                        <div
                                            key={food.fdcId}
                                            className="p-3 hover:bg-green-50 cursor-pointer border-b last:border-b-0"
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1">
                                                    <p className="font-semibold text-gray-800">{food.description}</p>
                                                    <p className="text-sm text-gray-600">
                                                        {food.calories} cal | {food.protein}g protein | {food.carbs}g carbs | {food.fat}g fat (per 100g)
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => addFoodEntry(food)}
                                                    className="ml-4 px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-semibold"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Amount & Unit */}
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Amount</label>
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="100"
                                    className="w-full px-4 py-2 border-2 border-green-300 rounded-lg focus:outline-none focus:border-green-500"
                                />
                            </div>
                            <div className="flex-1">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Unit</label>
                                <select
                                    value={unit}
                                    onChange={(e) => setUnit(e.target.value)}
                                    className="w-full px-4 py-2 border-2 border-green-300 rounded-lg focus:outline-none focus:border-green-500"
                                >
                                    <option value="grams">Grams (g)</option>
                                    <option value="ml">Milliliters (ml)</option>
                                    <option value="cups">Cups</option>
                                    <option value="tbsp">Tablespoons</option>
                                    <option value="tsp">Teaspoons</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Meal Sections */}
                {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((meal) => {
                    const mealEntries = getMealEntries(meal);
                    const mealTotals = getMealTotals(meal);

                    if (mealEntries.length === 0) return null;

                    return (
                        <div key={meal} className="bg-white rounded-2xl shadow-lg p-6 mb-6 border-2 border-green-400">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-green-800 capitalize">{meal}</h2>
                                <div className="text-sm text-gray-600 font-semibold">
                                    {mealTotals.calories} cal | {mealTotals.protein}g protein | {mealTotals.carbs}g carbs | {mealTotals.fat}g fat
                                </div>
                            </div>

                            <div className="space-y-2">
                                {mealEntries.map((entry) => (
                                    <div key={entry.id} className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                                        <div className="flex-1">
                                            <p className="font-semibold text-gray-800">{entry.foodName}</p>
                                            <p className="text-sm text-gray-600">
                                                {entry.amount} {entry.unit}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            {editingEntry === entry.id ? (
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="number"
                                                        value={editCalories}
                                                        onChange={(e) => setEditCalories(e.target.value)}
                                                        className="w-20 px-2 py-1 border-2 border-green-300 rounded"
                                                    />
                                                    <button onClick={() => saveEditedCalories(entry.id)} className="text-green-600 hover:text-green-800">
                                                        <Check className="w-5 h-5" />
                                                    </button>
                                                    <button onClick={cancelEdit} className="text-red-600 hover:text-red-800">
                                                        <X className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="text-right">
                                                        <p className="font-bold text-orange-700">{entry.calories} cal</p>
                                                        <p className="text-sm text-gray-600">
                                                            P: {entry.protein}g | C: {entry.carbs}g | F: {entry.fat}g
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={() => startEditCalories(entry)}
                                                        className="text-blue-600 hover:text-blue-800 p-2"
                                                    >
                                                        <Edit2 className="w-5 h-5" />
                                                    </button>
                                                    <button
                                                        onClick={() => deleteEntry(entry.id)}
                                                        className="text-red-600 hover:text-red-800 p-2"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}

                {entries.length === 0 && (
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center border-2 border-green-400">
                        <div className="text-6xl mb-4">🍽️</div>
                        <h3 className="text-xl font-bold text-gray-700 mb-2">No entries yet</h3>
                        <p className="text-gray-500">Start by searching and adding your first meal!</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FoodLogApp;