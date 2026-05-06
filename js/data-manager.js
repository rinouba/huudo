const DataManager = {
  STORAGE_KEY: 'hudoo_data',
  
  async loadJSON(filename) {
    try {
      const response = await fetch(`./data/${filename}.json`);
      if (!response.ok) throw new Error(`Failed to load ${filename}`);
      return await response.json();
    } catch (error) {
      const cached = localStorage.getItem(`hudoo_${filename}`);
      if (cached) return JSON.parse(cached);
      console.error(`Error loading ${filename}:`, error);
      return null;
    }
  },

  cacheJSON(filename, data) {
    localStorage.setItem(`hudoo_${filename}`, JSON.stringify(data));
  },

  getData() {
    const data = localStorage.getItem(this.STORAGE_KEY);
    if (!data) {
      return { history: [], lastQuoteDate: null, lastQuoteIndex: null };
    }
    return JSON.parse(data);
  },

  saveData(data) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
  },

  saveDailyResult(date, scores, answers) {
    const data = this.getData();
    const existingIndex = data.history.findIndex(h => h.date === date);
    
    const entry = {
      date,
      scores,
      answers,
      totalScore: Object.values(scores).reduce((a, b) => a + b, 0),
      weakestCategory: this.getWeakestCategory(scores),
      timestamp: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      data.history[existingIndex] = entry;
    } else {
      data.history.push(entry);
    }

    data.history.sort((a, b) => new Date(a.date) - new Date(b.date));
    this.saveData(data);
    return entry;
  },

  getWeakestCategory(scores) {
    let minScore = Infinity;
    let weakest = '';
    for (const [category, score] of Object.entries(scores)) {
      if (score < minScore) {
        minScore = score;
        weakest = category;
      }
    }
    return weakest;
  },

  getHistory() {
    return this.getData().history;
  },

  setDailyQuote(date, index) {
    const data = this.getData();
    data.lastQuoteDate = date;
    data.lastQuoteIndex = index;
    this.saveData(data);
  },

  getDailyQuote() {
    const data = this.getData();
    return { date: data.lastQuoteDate, index: data.lastQuoteIndex };
  },

  hasCompletedToday(date) {
    return this.getHistory().some(h => h.date === date);
  },

  getTodayResult() {
    const today = this.getTodayDate();
    return this.getHistory().find(h => h.date === today);
  },

  getTodayDate() {
    return new Date().toISOString().split('T')[0];
  }
};
