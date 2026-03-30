"use client";

import { useState, useEffect } from "react";
import { Menu, Plus, Send, Copy, Sparkles, ChevronDown, ChevronRight, Trash2, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Recipe = {
  id: string;
  name: string;
  brief: string;
  ingredients: string[];
  steps: string[];
  photoPrompt: string;
  cookingTime: string;
  yield: string;
  prepTime: string;
  chapter: string;
};

const CHAPTERS = [
  "Chapter 1 — The Copycat Kitchen",
  "Chapter 2 — Sauce Boss",
  "Chapter 3 — Dinner, Done.",
  "Chapter 4 — Less Is More",
  "Chapter 5 — Pure Comfort",
  "Chapter 6 — Sweet Sips & Treats",
];

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [currentRecipe, setCurrentRecipe] = useState<Recipe | null>(null);
  const [selectedChapter, setSelectedChapter] = useState(CHAPTERS[0]);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isChapterMenuOpen, setIsChapterMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  const filteredRecipes = recipes.filter(r => 
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleChapter = (chapterTitle: string) => {
    setExpandedChapters(prev => ({
      ...prev,
      [chapterTitle]: !prev[chapterTitle]
    }));
  };

  const groupedRecipes = filteredRecipes.reduce((acc, recipe) => {
    const chapter = recipe.chapter || "Uncategorized";
    if (!acc[chapter]) acc[chapter] = [];
    acc[chapter].push(recipe);
    return acc;
  }, {} as Record<string, Recipe[]>);

  useEffect(() => {
    async function fetchRecipes() {
      const { data, error } = await supabase
        .from('recipes')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (!error && data) {
        // Map database schema back to frontend model 
        // (handling "recipeYield" -> "yield")
        const formatted = data.map(dbItem => ({
          ...dbItem,
          yield: dbItem.recipeYield || dbItem.yield
        }));
        setRecipes(formatted);
      }
    }
    fetchRecipes();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt, chapter: selectedChapter }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate recipe');
      }

      const newRecipe = await response.json();
      
      setRecipes((prev) => [newRecipe, ...prev]);
      setCurrentRecipe(newRecipe);
      setPrompt("");
    } catch (error) {
      console.error(error);
      alert("Error generating recipe. Make sure your API keys are configured.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewRecipe = () => {
    setCurrentRecipe(null);
    setPrompt("");
  };

  const handleDeleteRecipe = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Optimistic UI update
    setRecipes(prev => prev.filter(r => r.id !== id));
    if (currentRecipe?.id === id) {
      setCurrentRecipe(null);
    }
    
    // Delete from Supabase
    const { error } = await supabase
      .from('recipes')
      .delete()
      .eq('id', id);
      
    if (error) {
      console.error("Failed to delete recipe:", error);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div 
        className={`fixed inset-y-0 left-0 w-72 bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 h-full flex flex-col">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 flex-shrink-0">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            My Recipes
          </h2>
          
          {/* Search Bar */}
          <div className="relative mb-4 flex-shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search recipes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto pr-2 pb-6 scrollbar-thin scrollbar-thumb-gray-200">
            {Object.keys(groupedRecipes).length === 0 ? (
              <p className="text-gray-400 text-sm">No recipes found.</p>
            ) : (
              Object.entries(groupedRecipes).map(([chapter, recipesInChapter]) => (
                <div key={chapter} className="space-y-1">
                  <button
                    onClick={() => toggleChapter(chapter)}
                    className="w-full flex items-center justify-between text-left text-xs font-bold text-gray-500 uppercase tracking-wider py-2 group hover:text-indigo-600 transition-colors"
                  >
                    <span>{chapter}</span>
                    {expandedChapters[chapter] ? (
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-400 transition-transform" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-indigo-400 transition-transform" />
                    )}
                  </button>
                  
                  {/* Recipes list - hidden if expandedChapters[chapter] is true (i.e. collapsed state) */}
                  <div className={`space-y-1 ${expandedChapters[chapter] ? 'hidden' : 'block'}`}>
                    {recipesInChapter.map((r) => (
                      <div key={r.id} className="relative group/recipe">
                        <button
                          onClick={() => {
                            setCurrentRecipe(r);
                            setSidebarOpen(false);
                          }}
                          className={`w-full text-left p-3 pr-10 rounded-xl transition-colors truncate text-sm font-medium ${
                            currentRecipe?.id === r.id
                              ? "bg-indigo-50 text-indigo-700"
                              : "text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {r.name}
                        </button>
                        <button
                          onClick={(e) => handleDeleteRecipe(r.id, e)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover/recipe:opacity-100 transition-all"
                          title="Delete recipe"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Header */}
        <header className="flex items-center justify-between p-6 bg-white/80 backdrop-blur-md sticky top-0 z-30">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <Menu className="w-6 h-6 text-gray-600" />
          </button>
          
          <h1 className="text-lg font-semibold text-gray-800 tracking-tight">Recipe Maker Pro</h1>
          
          <button 
            onClick={handleNewRecipe}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            title="New Recipe"
          >
            <Plus className="w-6 h-6 text-gray-600" />
          </button>
        </header>

        {/* Scrollable Area */}
        <main className="flex-1 overflow-y-auto w-full px-4 sm:px-6 lg:px-8 pb-32">
          <div className="max-w-4xl mx-auto w-full mt-8 flex flex-col items-center">
            
            {!currentRecipe && !isLoading && (
              <div className="w-full flex justify-center mb-8 relative">
                <div className="relative w-64">
                  <button
                    onClick={() => setIsChapterMenuOpen(!isChapterMenuOpen)}
                    className="w-full flex items-center justify-between px-6 py-3 bg-white border border-gray-200 shadow-sm rounded-full text-sm font-medium hover:bg-gray-50 transition-colors"
                  >
                    <span className="truncate">{selectedChapter}</span>
                    <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  </button>
                  
                  {isChapterMenuOpen && (
                    <div className="absolute top-full mt-2 w-full bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-20 overflow-hidden left-0">
                      {CHAPTERS.map((chapter) => (
                        <button
                          key={chapter}
                          onClick={() => {
                            setSelectedChapter(chapter);
                            setIsChapterMenuOpen(false);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-gray-50 text-sm transition-colors"
                        >
                          {chapter}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Generated Recipe Display */}
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 animate-pulse">
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6 text-indigo-500 animate-spin-slow" />
                </div>
                <p className="text-gray-500 font-medium">Drafting the perfect recipe...</p>
              </div>
            ) : currentRecipe ? (
              <div className="w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Meta details */}
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 relative group flex flex-col items-center justify-center">
                    <button 
                      onClick={() => handleCopy(currentRecipe.prepTime)}
                      className="absolute top-2 right-2 p-1.5 text-gray-300 hover:text-indigo-600 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Prep Time</p>
                    <p className="font-semibold text-gray-800">{currentRecipe.prepTime}</p>
                  </div>
                  <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 relative group flex flex-col items-center justify-center">
                    <button 
                      onClick={() => handleCopy(currentRecipe.cookingTime)}
                      className="absolute top-2 right-2 p-1.5 text-gray-300 hover:text-indigo-600 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Cook Time</p>
                    <p className="font-semibold text-gray-800">{currentRecipe.cookingTime}</p>
                  </div>
                  <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 relative group flex flex-col items-center justify-center">
                    <button 
                      onClick={() => handleCopy(currentRecipe.yield)}
                      className="absolute top-2 right-2 p-1.5 text-gray-300 hover:text-indigo-600 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Yield</p>
                    <p className="font-semibold text-gray-800">{currentRecipe.yield}</p>
                  </div>
                </div>

                {/* Brief */}
                <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 relative group">
                  <button 
                    onClick={() => handleCopy(currentRecipe.brief)}
                    className="absolute top-4 right-4 p-2 bg-gray-50 text-gray-400 hover:text-indigo-600 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <h3 className="text-xl font-semibold mb-4 text-gray-800">{currentRecipe.name}</h3>
                  <p className="text-gray-600 leading-relaxed text-sm sm:text-base">{currentRecipe.brief}</p>
                </div>

                {/* Ingredients & Steps Container */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Ingredients */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                        Ingredients
                      </h4>
                      <button 
                        onClick={() => handleCopy(currentRecipe.ingredients.map(ing => `• ${ing}`).join('\n'))}
                        className="p-1.5 text-gray-400 hover:bg-gray-100 hover:text-indigo-600 rounded-lg transition-all flex items-center gap-2 text-xs font-medium"
                        title="Copy all ingredients"
                      >
                        <Copy className="w-4 h-4" />
                        Copy All
                      </button>
                    </div>
                    {currentRecipe.ingredients.map((ing, i) => (
                      <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0" />
                          <span className="text-sm font-medium text-gray-700">{ing}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Steps */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-gray-800">Instructions</h4>
                      <button 
                        onClick={() => handleCopy(currentRecipe.steps.map((step, i) => `${i + 1}. ${step}`).join('\n\n'))}
                        className="p-1.5 text-gray-400 hover:bg-gray-100 hover:text-indigo-600 rounded-lg transition-all flex items-center gap-2 text-xs font-medium"
                        title="Copy all instructions"
                      >
                        <Copy className="w-4 h-4" />
                        Copy All
                      </button>
                    </div>
                    {currentRecipe.steps.map((step, i) => (
                      <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold mt-0.5">
                          {i + 1}
                        </div>
                        <p className="text-sm text-gray-700 flex-1 leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Photo Prompt */}
                <div className="bg-indigo-50/50 p-6 sm:p-8 rounded-3xl border border-indigo-100 relative group mt-8">
                  <p className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-3">Photo Generation Prompt</p>
                  <button 
                    onClick={() => handleCopy(currentRecipe.photoPrompt)}
                    className="absolute top-4 right-4 p-2 bg-white text-indigo-400 hover:text-indigo-600 hover:shadow-sm rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <p className="font-mono text-sm text-indigo-900 leading-relaxed pr-8">{currentRecipe.photoPrompt}</p>
                </div>
              </div>
            ) : null}
          </div>
        </main>

        {/* Input Area (Sticky Bottom) */}
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 bg-gradient-to-t from-white via-white/95 to-transparent pt-12">
          <form 
            onSubmit={handleGenerate}
            className="max-w-3xl mx-auto relative bg-white rounded-full shadow-lg shadow-gray-200/50 border border-gray-200 flex items-center overflow-hidden transition-all focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-300"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="What recipe should we make for this chapter?"
              className="flex-1 w-full py-4 pl-6 pr-14 outline-none text-gray-700 bg-transparent placeholder-gray-400"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !prompt.trim()}
              className="absolute right-2 p-2.5 bg-black text-white rounded-full hover:bg-gray-800 disabled:opacity-50 disabled:hover:bg-black transition-all"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
