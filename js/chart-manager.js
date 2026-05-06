const ChartManager = {
  resultsChart: null,
  historyChart: null,
  categoryNames: {
    emotional: 'عاطفي',
    cognitive: 'إدراكي',
    social: 'اجتماعي',
    physical: 'جسدي',
    behavioral: 'سلوكي'
  },

  renderResultsChart(scores, weakestCategory) {
    const ctx = document.getElementById('results-chart').getContext('2d');
    
    if (this.resultsChart) {
      this.resultsChart.destroy();
    }

    const labels = Object.keys(scores).map(k => this.categoryNames[k]);
    const data = Object.values(scores);
    const colors = Object.keys(scores).map(k => 
      k === weakestCategory ? 'rgba(255, 82, 82, 0.8)' : 'rgba(0, 200, 255, 0.8)'
    );
    const borders = Object.keys(scores).map(k => 
      k === weakestCategory ? 'rgba(255, 82, 82, 1)' : 'rgba(0, 200, 255, 1)'
    );

    this.resultsChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels,
        datasets: [{
          label: 'النتيجة',
          data,
          backgroundColor: 'rgba(0, 200, 255, 0.15)',
          borderColor: 'rgba(0, 200, 255, 1)',
          borderWidth: 2,
          pointBackgroundColor: colors,
          pointBorderColor: borders,
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: true,
            max: 100,
            ticks: {
              stepSize: 20,
              color: '#b0b8c8',
              backdropColor: 'transparent'
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.1)'
            },
            angleLines: {
              color: 'rgba(255, 255, 255, 0.1)'
            },
            pointLabels: {
              color: '#ffffff',
              font: {
                size: 12
              }
            }
          }
        },
        plugins: {
          legend: {
            display: false
          }
        }
      }
    });
  },

  renderHistoryChart(history) {
    const ctx = document.getElementById('history-chart').getContext('2d');
    
    if (this.historyChart) {
      this.historyChart.destroy();
    }

    if (history.length < 2) {
      ctx.fillStyle = '#b0b8c8';
      ctx.font = '16px Segoe UI, Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('تحتاج على الأقل يومين لعرض التقدم', ctx.canvas.width / 2, ctx.canvas.height / 2);
      return;
    }

    const recentHistory = history.slice(-14);
    const labels = recentHistory.map(h => {
      const date = new Date(h.date);
      return `${date.getDate()}/${date.getMonth() + 1}`;
    });

    const categories = ['emotional', 'cognitive', 'social', 'physical', 'behavioral'];
    const colors = [
      'rgba(255, 107, 107, 0.8)',
      'rgba(78, 205, 196, 0.8)',
      'rgba(255, 195, 18, 0.8)',
      'rgba(68, 160, 141, 0.8)',
      'rgba(162, 155, 254, 0.8)'
    ];

    const datasets = categories.map((cat, idx) => ({
      label: this.categoryNames[cat],
      data: recentHistory.map(h => h.scores[cat] || 0),
      borderColor: colors[idx],
      backgroundColor: colors[idx].replace('0.8', '0.1'),
      borderWidth: 2,
      tension: 0.4,
      pointRadius: 3,
      pointHoverRadius: 5
    }));

    this.historyChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: {
              stepSize: 20,
              color: '#b0b8c8'
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.1)'
            }
          },
          x: {
            ticks: {
              color: '#b0b8c8'
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.05)'
            }
          }
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#ffffff',
              boxWidth: 12,
              padding: 10,
              font: {
                size: 11
              }
            }
          }
        }
      }
    });
  }
};
