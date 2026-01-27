import React, { useState, useEffect } from 'react';
import { Calendar, Search, Plus, Trash2, Edit2, Check, X, User, LogOut } from 'lucide-react';

interface FoodEntry {
    id: string;
    foodName: string;
    meal: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    amount: number;
    unit: string;
    servingSize: number; // Base serving size from API
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    timestamp: string;
}

interface FoodSearchResult {
    fdcId: number;
    description: string;
    servingSize: number;  // NEW: Default serving size
    servingUnit: string;  // NEW: Default serving unit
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

    // NEW: State for adding food after selection
    const [selectedFood, setSelectedFood] = useState<FoodSearchResult | null>(null);
    const [amount, setAmount] = useState('1');

    const [editingEntry, setEditingEntry] = useState<string | null>(null);
    const [editCalories, setEditCalories] = useState('');
    const API_KEY = import.meta.env.VITE_USDA_API_KEY;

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


        // PRODUCTION: Use real USDA FoodData Central API
        try {
            const API_KEY = import.meta.env.VITE_USDA_API_KEY;

            if (!API_KEY) {
                console.error('USDA API key not found. Please add VITE_USDA_API_KEY to your .env file');
                setIsSearching(false);
                return;
            }

            const response = await fetch(
                `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&pageSize=10&api_key=${API_KEY}`
            );

            if (!response.ok) {
                throw new Error(`API request failed: ${response.status}`);
            }

            const data = await response.json();

            const results: FoodSearchResult[] = data.foods.map((food: any) => {
                const nutrients = food.foodNutrients || [];
                const getNutrient = (nutrientId: number) => {
                    const nutrient = nutrients.find((n: any) => n.nutrientId === nutrientId);
                    return nutrient ? nutrient.value : 0;
                };

                // Get serving size and unit from food portions
                let servingSize = 100; // Default to 100g
                let servingUnit = 'g';

                if (food.foodPortions && food.foodPortions.length > 0) {
                    const portion = food.foodPortions[0];
                    servingSize = portion.gramWeight || 100;
                    servingUnit = portion.modifier || 'serving';
                }

                return {
                    fdcId: food.fdcId,
                    description: food.description,
                    servingSize,
                    servingUnit,
                    calories: getNutrient(1008), // Energy (kcal)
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

    // NEW: Handle food selection
    const handleSelectFood = (food: FoodSearchResult) => {
        setSelectedFood(food);
        setAmount('1'); // Default to 1 serving
        setSearchResults([]);
        setSearchQuery('');
    };

    // NEW: Cancel food selection
    const handleCancelSelection = () => {
        setSelectedFood(null);
        setAmount('1');
    };

    // UPDATED: Add food entry with simplified calculation
    const addFoodEntry = () => {
        if (!selectedFood) return;

        if (!amount || parseFloat(amount) <= 0) {
            alert('Please enter a valid amount');
            return;
        }

        const amountNum = parseFloat(amount);

        // Calculate nutrition based on servings
        // API provides nutrition per 100g, so we need to calculate based on serving size
        const multiplier = (selectedFood.servingSize * amountNum) / 100;

        const newEntry: FoodEntry = {
            id: Date.now().toString(),
            foodName: selectedFood.description,
            meal: selectedMeal,
            amount: amountNum,
            unit: selectedFood.servingUnit,
            servingSize: selectedFood.servingSize,
            calories: Math.round(selectedFood.calories * multiplier),
            protein: Math.round(selectedFood.protein * multiplier * 10) / 10,
            carbs: Math.round(selectedFood.carbs * multiplier * 10) / 10,
            fat: Math.round(selectedFood.fat * multiplier * 10) / 10,
            timestamp: new Date().toISOString(),
        };

        const updatedEntries = [...entries, newEntry];
        saveEntries(updatedEntries);

        // Reset form
        setSelectedFood(null);
        setAmount('1');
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
            e.id === id ? {...e, calories: parseInt(editCalories) || e.calories} : e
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
            <div
                className="min-h-screen bg-gradient-to-br from-stone-200 via-amber-50 to-emerald-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full border border-stone-300">
                    <div className="text-center mb-8">
                        <div className="text-6xl mb-4">🥗</div>
                        <h1 className="text-3xl font-bold text-stone-800 mb-2">Food Log</h1>
                        <p className="text-stone-600">Track your daily nutrition</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-stone-700 mb-2">
                                Enter your name:
                            </label>
                            <input
                                type="text"
                                value={inputUsername}
                                onChange={(e) => setInputUsername(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                                placeholder="Your name..."
                                className="w-full px-4 py-3 border border-stone-300 rounded-xl focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 text-lg"
                            />
                        </div>

                        <button
                            onClick={handleLogin}
                            disabled={!inputUsername.trim()}
                            className="w-full bg-gradient-to-r from-emerald-700 to-teal-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl hover:from-emerald-600 hover:to-teal-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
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
        <div className="min-h-screen bg-gradient-to-br from-stone-200 via-amber-50 to-emerald-100 p-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-stone-300">
                    <div className="flex justify-between items-center flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-emerald-700 text-white p-3 rounded-full">
                                <User className="w-6 h-6"/>
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-stone-800">Food Log</h1>
                                <p className="text-stone-600">{username}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-emerald-700"/>
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="px-4 py-2 border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                                />
                            </div>

                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-800 rounded-lg hover:bg-red-100 transition font-semibold border border-red-200"
                            >
                                <LogOut className="w-4 h-4"/>
                                Logout
                            </button>
                        </div>
                    </div>
                </div>

                {/* Daily Summary */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-stone-300">
                    <h2 className="text-xl font-bold text-stone-800 mb-4">Daily Totals</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div
                            className="bg-gradient-to-br from-amber-100 to-amber-200 p-4 rounded-xl border border-amber-300">
                            <p className="text-sm font-semibold text-amber-900">Calories</p>
                            <p className="text-3xl font-bold text-amber-950">{dailyTotals.calories}</p>
                        </div>
                        <div className="bg-gradient-to-br from-sky-100 to-sky-200 p-4 rounded-xl border border-sky-300">
                            <p className="text-sm font-semibold text-sky-900">Protein</p>
                            <p className="text-3xl font-bold text-sky-950">{dailyTotals.protein}g</p>
                        </div>
                        <div
                            className="bg-gradient-to-br from-yellow-100 to-yellow-200 p-4 rounded-xl border border-yellow-300">
                            <p className="text-sm font-semibold text-yellow-900">Carbs</p>
                            <p className="text-3xl font-bold text-yellow-950">{dailyTotals.carbs}g</p>
                        </div>
                        <div
                            className="bg-gradient-to-br from-rose-100 to-rose-200 p-4 rounded-xl border border-rose-300">
                            <p className="text-sm font-semibold text-rose-900">Fat</p>
                            <p className="text-3xl font-bold text-rose-950">{dailyTotals.fat}g</p>
                        </div>
                    </div>
                </div>

                {/* Add Food Form */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-stone-300">
                    <h2 className="text-xl font-bold text-stone-800 mb-4 flex items-center gap-2">
                        <Plus className="w-6 h-6 text-emerald-700"/>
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
                                            ? 'bg-emerald-700 text-white shadow-md'
                                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-300'
                                    }`}
                                >
                                    {meal}
                                </button>
                            ))}
                        </div>

                        {!selectedFood ? (
                            // Search Food
                            <div className="relative">
                                <div className="relative">
                                    <Search className="absolute left-3 top-3 w-5 h-5 text-stone-400"/>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search for food..."
                                        className="w-full pl-10 pr-4 py-3 border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                                    />
                                </div>

                                {isSearching && (
                                    <div
                                        className="absolute z-10 w-full mt-2 bg-white border border-stone-300 rounded-lg shadow-xl p-4 text-center">
                                        <p className="text-stone-600">Searching...</p>
                                    </div>
                                )}

                                {searchResults.length > 0 && !isSearching && (
                                    <div
                                        className="absolute z-10 w-full mt-2 bg-white border border-stone-300 rounded-lg shadow-xl max-h-64 overflow-y-auto">
                                        {searchResults.map((food) => (
                                            <div
                                                key={food.fdcId}
                                                onClick={() => handleSelectFood(food)}
                                                className="p-3 hover:bg-emerald-50 cursor-pointer border-b border-stone-200 last:border-b-0"
                                            >
                                                <p className="font-semibold text-stone-800">{food.description}</p>
                                                <p className="text-sm text-stone-600">
                                                    Per {food.servingSize}g ({food.servingUnit}): {food.calories} cal
                                                    | {food.protein}g protein | {food.carbs}g carbs | {food.fat}g fat
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            // Selected Food - Amount Entry
                            <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-4">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex-1">
                                        <h3 className="font-bold text-stone-800">{selectedFood.description}</h3>
                                        <p className="text-sm text-stone-600">
                                            Per {selectedFood.servingSize}g
                                            ({selectedFood.servingUnit}): {selectedFood.calories} cal
                                            | {selectedFood.protein}g protein | {selectedFood.carbs}g carbs
                                            | {selectedFood.fat}g fat
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleCancelSelection}
                                        className="text-red-700 hover:text-red-900 p-1"
                                    >
                                        <X className="w-5 h-5"/>
                                    </button>
                                </div>

                                <div className="flex gap-4 items-end">
                                    <div className="flex-1">
                                        <label className="block text-sm font-semibold text-stone-700 mb-2">
                                            Number of servings
                                        </label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            min="0.1"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="1"
                                            className="w-full px-4 py-2 border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-sm font-semibold text-stone-700 mb-2">
                                            Unit
                                        </label>
                                        <div
                                            className="px-4 py-2 bg-stone-100 border border-stone-300 rounded-lg text-stone-700">
                                            {selectedFood.servingUnit} ({selectedFood.servingSize}g)
                                        </div>
                                    </div>
                                    <button
                                        onClick={addFoodEntry}
                                        className="px-6 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-600 transition font-semibold flex items-center gap-2 shadow-md"
                                    >
                                        <Plus className="w-5 h-5"/>
                                        Add to {selectedMeal}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Meal Sections */}
                {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((meal) => {
                    const mealEntries = getMealEntries(meal);
                    const mealTotals = getMealTotals(meal);

                    if (mealEntries.length === 0) return null;

                    return (
                        <div key={meal} className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-stone-300">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-stone-800 capitalize">{meal}</h2>
                                <div className="text-sm text-stone-600 font-semibold">
                                    {mealTotals.calories} cal | {mealTotals.protein}g protein | {mealTotals.carbs}g
                                    carbs | {mealTotals.fat}g fat
                                </div>
                            </div>

                            <div className="space-y-2">
                                {mealEntries.map((entry) => (
                                    <div key={entry.id}
                                         className="flex items-center justify-between p-4 bg-stone-50 rounded-lg border border-stone-200">
                                        <div className="flex-1">
                                            <p className="font-semibold text-stone-800">{entry.foodName}</p>
                                            <p className="text-sm text-stone-600">
                                                {entry.amount} {entry.unit} ({entry.amount * entry.servingSize}g)
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            {editingEntry === entry.id ? (
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="number"
                                                        value={editCalories}
                                                        onChange={(e) => setEditCalories(e.target.value)}
                                                        className="w-20 px-2 py-1 border border-stone-300 rounded focus:outline-none focus:border-emerald-600"
                                                    />
                                                    <button onClick={() => saveEditedCalories(entry.id)}
                                                            className="text-emerald-700 hover:text-emerald-900">
                                                        <Check className="w-5 h-5"/>
                                                    </button>
                                                    <button onClick={cancelEdit}
                                                            className="text-red-700 hover:text-red-900">
                                                        <X className="w-5 h-5"/>
                                                    </button>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="text-right">
                                                        <p className="font-bold text-amber-900">{entry.calories} cal</p>
                                                        <p className="text-sm text-stone-600">
                                                            P: {entry.protein}g | C: {entry.carbs}g | F: {entry.fat}g
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={() => startEditCalories(entry)}
                                                        className="text-sky-700 hover:text-sky-900 p-2"
                                                    >
                                                        <Edit2 className="w-5 h-5"/>
                                                    </button>
                                                    <button
                                                        onClick={() => deleteEntry(entry.id)}
                                                        className="text-red-700 hover:text-red-900 p-2"
                                                    >
                                                        <Trash2 className="w-5 h-5"/>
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
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-stone-300">
                        <div className="text-6xl mb-4">🍽️</div>
                        <h3 className="text-xl font-bold text-stone-700 mb-2">No entries yet</h3>
                        <p className="text-stone-500">Start by searching and adding your first meal!</p>
                    </div>
                )}
            </div>
        </div>
    );
}
export default FoodLogApp;