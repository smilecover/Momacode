import { facts, type Topic } from './model'

// Prefer variations that create an observable difference with the supplied markup.
const variations: Record<string,string[]> = {
  'display': ['grid','block','inline-flex','none'],
  'position': ['relative','static','fixed'],
  'justify-content': ['center','flex-start','space-around','space-evenly'],
  'align-items': ['stretch','flex-start','flex-end','baseline'],
  'grid-template-columns': ['80px 1fr','1fr 2fr','repeat(3, 1fr)','none'],
  'grid-template-rows': ['repeat(3, 48px)','1fr 2fr 1fr'],
  'grid-column': ['2 / span 2','auto','1 / 2'],
  'grid-row': ['2 / 4','auto','1 / 2'],
  'grid-template-areas': ['"lead left" "lead right"','"left right" "lead lead"'],
  'flex': ['0 0 80px','2 0 60%','none','auto'],
  'flex-flow': ['row wrap','row-reverse nowrap'],
  'flex-direction': ['row','row-reverse','column-reverse'],
  'gap': ['0','16px','8px 24px'],
  'margin': ['0','24px','0 36px','20px 8px'],
  'padding': ['0','24px','4px 28px'],
  'border-radius': ['0','50%','8px 32px'],
  'border': ['none','2px solid teal','8px double #2563eb'],
  'box-shadow': ['none','inset 0 0 12px #1964dc80','6px 6px 0 coral'],
  'box-sizing': ['content-box'],
  'aspect-ratio': ['1','4 / 3','auto'],
  'width': ['50%','100%','fit-content','auto'],
  'height': ['auto','160px','50vh'],
  'font-size': ['14px','22px','2rem','120%'],
  'font-family': ['monospace','serif','sans-serif'],
  'font-weight': ['300','400','900'],
  'line-height': ['1','2','28px','normal'],
  'text-overflow': ['clip'],
  'text-align': ['left','right','justify','end'],
  'letter-spacing': ['normal','2px','-1px'],
  'writing-mode': ['vertical-lr','horizontal-tb'],
  'object-fit': ['cover','fill','none','scale-down'],
  'object-position': ['left center','center','85% 50%'],
  'background-size': ['cover','contain','40px 28px'],
  'background-image': ['none','radial-gradient(gold, coral)'],
  'background': ['teal','#fef3c7','linear-gradient(90deg, pink, gold)'],
  'filter': ['grayscale(1)','invert(1)','none'],
  'clip-path': ['circle(40%)','inset(8px)','none'],
  'transform': ['rotate(-12deg)','scale(1.4)','translateY(28px)','none'],
  'transform-origin': ['center','bottom right'],
  'rotate': ['30deg','0deg','90deg'],
  'scale': ['0.8','1.4','1 1.5'],
  'translate': ['0','50%','12px 30px'],
  'animation-duration': ['500ms','1s','5s'],
  'transition-duration': ['0s','250ms','2s'],
  'animation-iteration-count': ['1','4','infinite'],
  'scroll-snap-type': ['y proximity','none'],
  'scroll-snap-align': ['start','end','none'],
  'white-space': ['normal','pre','nowrap','pre-line'],
  'fill': ['tomato','none','#15b798'],
  'stroke': ['teal','none','#9333ea'],
  'stroke-dasharray': ['none','4 6','12 4'],
  'opacity': ['0','0.25','0.8','1'],
  'z-index': ['-1','0','auto'],
  '--*': ['#d946ef','teal','orange'],
}

export function valuesFor(item: Topic) {
  const name = item.name === '--*' ? '--accent' : item.name
  const meta = facts[item.name]
  const key = meta.alias ?? item.name
  const terms = (meta.syntax ?? '').replace(/<[^>]*>/g,' ').match(/-?[a-z][a-z0-9-]*/gi) ?? []
  const extra = variations[key] ?? (key.endsWith('color') ? ['coral','teal','#7c3aed','currentColor'] :
    /^-?\d+(\.\d+)?px$/.test(item.value) ? ['0px','4px','24px','48px'] :
    /^\d+$/.test(item.value) ? ['1','2','4'] : [])
  const choices = [...extra,...terms,meta.initial ?? '', 'initial', 'inherit']
  return [...new Set([item.value,...choices.filter(x => x && CSS.supports(name,x))])].slice(0,5)
}
