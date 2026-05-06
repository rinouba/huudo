const Questionnaire = {
  questions: null,
  dailyQuestions: [],
  currentQuestionIndex: 0,
  answers: {},
  categories: ['emotional', 'cognitive', 'social', 'physical', 'behavioral'],
  categoryNames: {
    emotional: 'عاطفي',
    cognitive: 'إدراكي',
    social: 'اجتماعي',
    physical: 'جسدي',
    behavioral: 'سلوكي'
  },
  answerOptions: [
    { label: 'ضعيف', value: 1 },
    { label: 'مقبول', value: 2 },
    { label: 'جيد', value: 3 },
    { label: 'ممتاز', value: 4 }
  ],

  async init() {
    this.questions = await DataManager.loadJSON('questions');
    if (!this.questions) return false;
    DataManager.cacheJSON('questions', this.questions);
    this.selectDailyQuestions();
    return true;
  },

  selectDailyQuestions() {
    this.dailyQuestions = [];
    const seed = this.getDailySeed();

    for (const category of this.categories) {
      const categoryQuestions = this.questions[category];
      const count = this.getRandomNumber(2, 3, seed + category.length);
      const selected = this.shuffleArray(categoryQuestions, seed + category.charCodeAt(0)).slice(0, count);
      
      selected.forEach(q => {
        this.dailyQuestions.push({
          ...q,
          category
        });
      });
    }

    this.dailyQuestions = this.shuffleArray(this.dailyQuestions, seed + 100);
  },

  getDailySeed() {
    const today = DataManager.getTodayDate();
    return today.split('-').join('') * 1;
  },

  getRandomNumber(min, max, seed) {
    const random = this.seededRandom(seed);
    return Math.floor(random * (max - min + 1)) + min;
  },

  seededRandom(seed) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  },

  shuffleArray(array, seed) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(this.seededRandom(seed + i) * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  },

  renderQuestions(container) {
    container.innerHTML = '';
    
    this.dailyQuestions.forEach((q, index) => {
      const slide = document.createElement('div');
      slide.className = 'question-slide';
      slide.dataset.index = index;

      slide.innerHTML = `
        <div class="question-card">
          <span class="category-label">${this.categoryNames[q.category]}</span>
          <p class="question-text">${q.text}</p>
          <div class="options">
            ${this.answerOptions.map(opt => `
              <button class="option-btn" data-question="${q.id}" data-value="${opt.value}">
                ${opt.label}
              </button>
            `).join('')}
          </div>
        </div>
      `;

      container.appendChild(slide);
    });

    this.attachOptionListeners();
  },

  attachOptionListeners() {
    document.querySelectorAll('.option-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const questionId = e.target.dataset.question;
        const value = parseInt(e.target.dataset.value);
        
        const siblings = e.target.parentElement.querySelectorAll('.option-btn');
        siblings.forEach(s => s.classList.remove('selected'));
        e.target.classList.add('selected');
        
        this.answers[questionId] = value;
        
        this.updateNavigation();
      });
    });
  },

  updateSliderPosition() {
    const slider = document.getElementById('questions-slider');
    slider.style.transform = `translateX(${this.currentQuestionIndex * 100}%)`;
  },

  updateCounter() {
    const counter = document.getElementById('question-counter');
    counter.textContent = `${this.currentQuestionIndex + 1} / ${this.dailyQuestions.length}`;
  },

  updateProgressBar() {
    const bar = document.getElementById('progress-bar');
    const progress = ((this.currentQuestionIndex + 1) / this.dailyQuestions.length) * 100;
    bar.style.width = `${progress}%`;
  },

  updateNavigation() {
    const navContainer = document.getElementById('navigation-container');
    navContainer.classList.remove('hidden');
    
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    
    prevBtn.disabled = this.currentQuestionIndex === 0;
    prevBtn.style.opacity = this.currentQuestionIndex === 0 ? '0.5' : '1';
    
    const allAnswered = Object.keys(this.answers).length === this.dailyQuestions.length;
    const isLast = this.currentQuestionIndex === this.dailyQuestions.length - 1;
    
    nextBtn.textContent = (allAnswered && isLast) ? 'عرض النتائج' : 'التالي';
  },

  goToQuestion(index) {
    if (index < 0 || index >= this.dailyQuestions.length) return;
    this.currentQuestionIndex = index;
    this.updateSliderPosition();
    this.updateCounter();
    this.updateProgressBar();
    this.updateNavigation();
  },

  next() {
    const currentQ = this.dailyQuestions[this.currentQuestionIndex];
    if (!this.answers[currentQ.id]) return;
    
    if (this.currentQuestionIndex < this.dailyQuestions.length - 1) {
      this.goToQuestion(this.currentQuestionIndex + 1);
    }
  },

  prev() {
    if (this.currentQuestionIndex > 0) {
      this.goToQuestion(this.currentQuestionIndex - 1);
    }
  },

  isComplete() {
    return Object.keys(this.answers).length === this.dailyQuestions.length;
  },

  calculateScores() {
    const scores = {};
    const categoryCounts = {};

    for (const category of this.categories) {
      scores[category] = 0;
      categoryCounts[category] = 0;
    }

    this.dailyQuestions.forEach(q => {
      if (this.answers[q.id]) {
        scores[q.category] += this.answers[q.id];
        categoryCounts[q.category]++;
      }
    });

    for (const category of this.categories) {
      if (categoryCounts[category] > 0) {
        scores[category] = (scores[category] / (categoryCounts[category] * 4)) * 100;
      }
    }

    return scores;
  },

  reset() {
    this.currentQuestionIndex = 0;
    this.answers = {};
  }
};
