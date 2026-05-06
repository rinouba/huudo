const UI = {
  currentScreen: 'home',
  recommendations: null,
  exercises: null,
  breathingInterval: null,
  timerInterval: null,
  timerDuration: 300,
  timerRemaining: 0,

  async init() {
    this.recommendations = await DataManager.loadJSON('recommendations');
    this.exercises = await DataManager.loadJSON('exercises');
    
    if (this.recommendations) DataManager.cacheJSON('recommendations', this.recommendations);
    if (this.exercises) DataManager.cacheJSON('exercises', this.exercises);

    this.setupNavigation();
    this.setupQuestionnaire();
    this.setupRecommendations();
    this.checkDailyState();
  },

  setupNavigation() {
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const screen = tab.dataset.screen;
        this.showScreen(screen);
        
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        if (screen === 'history') {
          this.renderHistory();
        }
      });
    });
  },

  setupQuestionnaire() {
    document.getElementById('start-btn').addEventListener('click', () => {
      this.startQuestionnaire();
    });

    document.getElementById('first-start-btn').addEventListener('click', () => {
      this.startQuestionnaire();
    });

    document.getElementById('next-btn').addEventListener('click', () => {
      if (Questionnaire.isComplete() && Questionnaire.currentQuestionIndex === Questionnaire.dailyQuestions.length - 1) {
        this.showResults();
      } else {
        Questionnaire.next();
      }
    });

    document.getElementById('prev-btn').addEventListener('click', () => {
      Questionnaire.prev();
    });

    document.getElementById('home-from-results-btn').addEventListener('click', () => {
      this.showScreen('home');
      document.querySelector('[data-screen="home"]').classList.add('active');
      document.querySelector('[data-screen="history"]').classList.remove('active');
    });

    document.getElementById('exercises-btn').addEventListener('click', () => {
      this.showScreen('recommendations');
    });

    document.getElementById('back-from-exercises-btn').addEventListener('click', () => {
      this.showScreen('results');
    });

    this.setupSwipe();
  },

  setupSwipe() {
    const container = document.getElementById('slider-container');
    let startX = 0;
    let isDragging = false;

    container.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      isDragging = true;
    });

    container.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
    });

    container.addEventListener('touchend', (e) => {
      if (!isDragging) return;
      isDragging = false;
      
      const endX = e.changedTouches[0].clientX;
      const diff = startX - endX;

      if (Math.abs(diff) > 50) {
        if (diff > 0) {
          Questionnaire.next();
        } else {
          Questionnaire.prev();
        }
      }
    });

    container.addEventListener('mousedown', (e) => {
      startX = e.clientX;
      isDragging = true;
    });

    container.addEventListener('mouseup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      
      const diff = startX - e.clientX;

      if (Math.abs(diff) > 50) {
        if (diff > 0) {
          Questionnaire.next();
        } else {
          Questionnaire.prev();
        }
      }
    });
  },

  setupRecommendations() {
    document.getElementById('start-breathing-btn').addEventListener('click', () => {
      this.startBreathing();
    });

    document.getElementById('stop-breathing-btn').addEventListener('click', () => {
      this.stopBreathing();
    });

    document.getElementById('start-timer-btn').addEventListener('click', () => {
      this.startRelaxationTimer();
    });

    document.getElementById('stop-timer-btn').addEventListener('click', () => {
      this.stopRelaxationTimer();
    });

    document.querySelectorAll('.timer-option').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.timer-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.timerDuration = parseInt(btn.dataset.time);
        this.updateTimerDisplay(this.timerDuration);
      });
    });
  },

  checkDailyState() {
    const today = DataManager.getTodayDate();
    const quoteContainer = document.getElementById('quote-container');
    const welcomeContainer = document.getElementById('welcome-container');

    const hasCompleted = DataManager.hasCompletedToday(today);
    
    if (hasCompleted) {
      const result = DataManager.getTodayResult();
      this.showExistingResult(result);
      return;
    }

    const savedQuote = DataManager.getDailyQuote();
    
    if (savedQuote.date === today) {
      this.showDailyQuote(savedQuote.index, false);
    } else {
      this.showNewQuote();
    }
  },

  showNewQuote() {
    DataManager.loadJSON('quotes').then(quotesData => {
      if (!quotesData) return;
      DataManager.cacheJSON('quotes', quotesData);
      
      const index = Math.floor(Math.random() * quotesData.quotes.length);
      this.showDailyQuote(index, true);
    });
  },

  showDailyQuote(index, save) {
    const quoteContainer = document.getElementById('quote-container');
    const welcomeContainer = document.getElementById('welcome-container');
    
    DataManager.loadJSON('quotes').then(quotesData => {
      if (!quotesData) return;
      
      document.getElementById('daily-quote').textContent = quotesData.quotes[index];
      quoteContainer.classList.remove('hidden');
      welcomeContainer.classList.add('hidden');

      if (save) {
        DataManager.setDailyQuote(DataManager.getTodayDate(), index);
      }
    });
  },

  showExistingResult(result) {
    this.showScreen('results');
    ChartManager.renderResultsChart(result.scores, result.weakestCategory);
    
    const rec = this.recommendations[result.weakestCategory];
    if (rec) {
      document.getElementById('weakest-category').innerHTML = `
        <h3>المجال الأكثر تأثراً: ${Questionnaire.categoryNames[result.weakestCategory]}</h3>
      `;
      document.getElementById('analysis-text').textContent = rec.analysis;
      document.getElementById('recommendation-text').textContent = rec.recommendation;
    }
  },

  async startQuestionnaire() {
    const initialized = await Questionnaire.init();
    if (!initialized) return;

    Questionnaire.reset();
    
    this.showScreen('questionnaire');
    
    const slider = document.getElementById('questions-slider');
    Questionnaire.renderQuestions(slider);
    Questionnaire.goToQuestion(0);
    
    document.getElementById('navigation-container').classList.add('hidden');
  },

  showResults() {
    const scores = Questionnaire.calculateScores();
    const weakest = DataManager.getWeakestCategory(scores);
    const today = DataManager.getTodayDate();

    DataManager.saveDailyResult(today, scores, Questionnaire.answers);

    const rec = this.recommendations[weakest];
    
    document.getElementById('weakest-category').innerHTML = `
      <h3>المجال الأكثر تأثراً: ${Questionnaire.categoryNames[weakest]}</h3>
    `;
    document.getElementById('analysis-text').textContent = rec ? rec.analysis : '';
    document.getElementById('recommendation-text').textContent = rec ? rec.recommendation : '';

    ChartManager.renderResultsChart(scores, weakest);
    this.showScreen('results');
  },

  showScreen(screenName) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    
    const targetScreen = document.getElementById(`${screenName}-screen`);
    if (targetScreen) {
      targetScreen.classList.remove('hidden');
      targetScreen.classList.add('active');
    }

    this.currentScreen = screenName;
  },

  startBreathing() {
    const circle = document.getElementById('breathing-circle');
    const text = document.getElementById('breathing-text');
    const instructions = document.getElementById('breathing-instructions');
    
    if (!this.exercises) return;

    const { inhaleTime, holdTime, exhaleTime, cycles } = this.exercises.breathing;
    instructions.innerHTML = this.exercises.breathing.instructions.map(i => `<p>${i}</p>`).join('');
    
    document.getElementById('start-breathing-btn').classList.add('hidden');
    document.getElementById('stop-breathing-btn').classList.remove('hidden');

    let currentCycle = 0;
    let phase = 0;

    const phases = [
      { name: 'استنشق', duration: inhaleTime, class: 'inhale' },
      { name: 'احبس', duration: holdTime, class: 'hold' },
      { name: 'ازفر', duration: exhaleTime, class: 'exhale' }
    ];

    const runPhase = () => {
      if (currentCycle >= cycles) {
        this.stopBreathing();
        return;
      }

      const currentPhase = phases[phase];
      text.textContent = currentPhase.name;
      circle.className = 'breathing-circle ' + currentPhase.class;

      phase = (phase + 1) % 3;
      if (phase === 0) currentCycle++;

      this.breathingInterval = setTimeout(runPhase, currentPhase.duration);
    };

    runPhase();
  },

  stopBreathing() {
    if (this.breathingInterval) {
      clearTimeout(this.breathingInterval);
      this.breathingInterval = null;
    }
    
    const circle = document.getElementById('breathing-circle');
    circle.className = 'breathing-circle';
    document.getElementById('breathing-text').textContent = 'استنشق';
    
    document.getElementById('start-breathing-btn').classList.remove('hidden');
    document.getElementById('stop-breathing-btn').classList.add('hidden');
  },

  startRelaxationTimer() {
    this.timerRemaining = this.timerDuration;
    this.updateTimerDisplay(this.timerRemaining);

    document.getElementById('start-timer-btn').classList.add('hidden');
    document.getElementById('stop-timer-btn').classList.remove('hidden');

    this.timerInterval = setInterval(() => {
      this.timerRemaining--;
      this.updateTimerDisplay(this.timerRemaining);

      if (this.timerRemaining <= 0) {
        this.stopRelaxationTimer();
      }
    }, 1000);
  },

  stopRelaxationTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    
    document.getElementById('start-timer-btn').classList.remove('hidden');
    document.getElementById('stop-timer-btn').classList.add('hidden');
    this.updateTimerDisplay(this.timerDuration);
  },

  updateTimerDisplay(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    document.getElementById('timer-display').textContent = 
      `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  },

  renderHistory() {
    const history = DataManager.getHistory();
    
    ChartManager.renderHistoryChart(history);
    
    const summary = document.getElementById('history-summary');
    if (history.length === 0) {
      summary.textContent = 'لا توجد بيانات بعد. ابدأ التقييم اليومي اليوم!';
      return;
    }

    const totalDays = history.length;
    const avgScore = Math.round(history.reduce((sum, h) => sum + h.totalScore / 5, 0) / totalDays);
    const bestDay = history.reduce((best, h) => 
      h.totalScore > best.totalScore ? h : best, history[0]);

    summary.innerHTML = `
      <p>إجمالي الأيام: <strong>${totalDays}</strong></p>
      <p>متوسط النتيجة: <strong>${avgScore}%</strong></p>
      <p>أفضل يوم: <strong>${new Date(bestDay.date).toLocaleDateString('ar')}</strong></p>
    `;
  }
};
