const c = n => `rgb(var(--${n}) / <alpha-value>)`
export default {darkMode:'class',content:['./index.html','./src/**/*.{ts,tsx}'],
theme:{extend:{colors:{bg:c('bg'),surface:c('surface'),ink:c('ink'),muted:c('muted'),line:c('line'),primary:c('primary'),'primary-ink':c('primary-ink'),emerald:c('emerald'),cyan:c('cyan'),danger:c('danger')},
fontFamily:{sans:['"Plus Jakarta Sans"','system-ui','sans-serif']},borderRadius:{xl:'14px','2xl':'20px'}}},plugins:[]}
