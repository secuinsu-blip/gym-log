const c = n => `var(--${n})`;
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { bg:c('bg'), card:c('card'), card2:c('card2'), line:c('line'), ink:c('ink'), mute:c('mute'), sub:c('sub'), brand:c('brand'), blueInk:c('blueInk'), goodSoft:c('goodSoft'), blue:c('blue'), blueSoft:c('blueSoft'), warn:c('warn'), warnSoft:c('warnSoft'), good:c('good'), gold:c('gold'), goldSoft:c('goldSoft') },
      fontFamily: { sans:['"Pretendard Variable"', 'Pretendard', 'system-ui', 'sans-serif'] },
      borderRadius: { xl2:'18px' }
    }
  },
  plugins: []
};
