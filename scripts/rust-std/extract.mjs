// Pinned rustdoc HTML → plain text. Never ship executable rustdoc markup.
const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',thinsp:' ',hellip:'…',rsquo:'’',lsquo:'‘',ndash:'–',mdash:'—'}
function decode(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m,code) => {
    if (!code.startsWith('#')) return entities[code] ?? m
    return String.fromCodePoint(code[1]==='x'?parseInt(code.slice(2),16):Number(code.slice(1)))
  })
}
function clean(s) {
  return decode(s.replace(/<a [^>]*class="(?:anchor|doc-anchor|tooltip)"[^>]*>.*?<\/a>/gs,'')
    .replace(/<wbr\s*\/?>/g,'').replace(/<[^>]*>/g,'')).trim()
}
function plain(s) {
  return clean(s.replace(/<\/?(?:div|p|br)\b[^>]*>/g,' ')).replace(/\s+/g,' ')
}
function body(html) {
  const start = html.indexOf('<div class="docblock">')
  if (start<0) return ''
  const div = /<\/?div\b/g
  div.lastIndex=start
  let depth=0, end=html.length, match
  while ((match=div.exec(html))) {
    depth += match[0][1]==='/' ? -1:1
    if (!depth) { end = match.index; break }
  }
  const saved=[]
  let s=html.slice(start,end)
    .replace(/(?:<div class="example-wrap([^"]*)">(?:<a [^>]*>[^<]*<\/a>)?)?<pre\b([^>]*)>(.*?)<\/pre>/gs, (_,wrapper,attr,code)=>{
      const mode = attr.includes('rust-example') ? (wrapper?.match(/compile_fail|ignore|no_run|should_panic/)?.[0] ?? 'rust') : 'text'
      const value = clean(code.replace(/<span class="boring">.*?<\/span>/gs,''))
      return '\n\n\u0001'+ (saved.push({mode,value})-1)+'\u0001\n\n'
    })
    .replace(/<a class="doc-anchor"[^>]*>§<\/a>/g,'')
    .replace(/<h[1-6][^>]*>/g,'\n\n## ').replace(/<\/h[1-6]>/g,'\n\n')
    .replace(/<(?:br|hr)\b[^>]*>/g,'\n\n').replace(/<li\b[^>]*>/g,'\n\n• ')
    .replace(/<\/(?:p|ul|ol|tr|dd|blockquote|details)>/g,'\n\n')
    .replace(/<\/(?:td|th)>/g,' | ').replace(/<code>|<\/code>/g,'\u0060')
  s=clean(s)
  return s.split(/\n\s*\n/).map(p=>p.replace(/\s+/g,' ').trim()).filter(Boolean).map(p=>{
    const m=p.match(/^\u0001(\d+)\u0001$/)
    return m ? saved[Number(m[1])] : p
  })
}
const attrs = /<span class="since[^"]*" title="Stable since Rust version ([^", ]+)(?:, const (?:since )?([^"]+))?"/
function record(id,html,top,mode='') {
  const docStart=html.indexOf('<div class="docblock">')
  const header=docStart<0 ? html : html.slice(0,docStart)
  const meta=header.split('<span class="item-info">')[1] ?? ''
  const info=plain(meta.split(/<\/summary>|<details |<div class="impl-items"|<h[2-6] /)[0]).replace(/Expand description$/,'').trim()
  const stamp=header.match(attrs)
  const deprecated=meta.includes('stab deprecated') ? (info.match(/Deprecated since (\d+\.\d+(?:\.\d+)?)/i)?.[1] ?? (info.includes('Deprecating in a future version')?'future':'?')) : ''
  const unstable=meta.includes('stab unstable')
  const source=header.match(/class="src[^"]*" href="(?:\.\.\/)*src\/([^"]+)"/)?.[1] ?? ''
  const signature=top ? header.match(/<pre class="rust item-decl"><code>(.*?)<\/code><\/pre>/s)?.[1] :
    header.match(/<h[34] class="code-header">(.*?)<\/h[34]>/s)?.[1] ?? header.match(/<code>(.*?)<\/code>/s)?.[1]
  const sig=signature ? clean(signature.replace(/<summary\b[^>]*>.*?<\/summary>/gs,'').replace(/<div class="code-attribute">(.*?)<\/div>/g,'$1\n')
    .replace(/<div class="where">/g,'\n').replace(/<\/div>\{/g,'\n{')) : ''
  const flags = mode + (unstable?'u':'') + (meta.includes('stab portability')?'p':'') + (/\bunsafe (?:extern .*? )?(?:fn|trait)/.test(sig)?'s':'')
  const index = [id,stamp?.[1] ?? '',deprecated,stamp?.[2] ?? '',flags]
  return {index, detail:{sig,info,source,body:body(html) || []}}
}

const member = /<(?:section|span) id="((?:method|tymethod|associatedconstant|associatedtype|variant|structfield)\.[^"]+)" class="(?![^"]*trait-impl)[^"]*">/g
export function extract(path,html) {
  if (path.endsWith('/all.html') || !html.includes('id="main-content"')) return []
  const slug=path.slice(0,-5)
  const start=html.indexOf('</rustdoc-toolbar>')
  if(start<0) throw Error('Unknown rustdoc header: '+path)
  const main=html.slice(start)
  const heading=main.search(/<h2 id="[^"]+" class="[^"]*section-header"/)
  const page=record(slug,heading<0?main:main.slice(0,heading),true)
  const output=[page]
  const deref=main.indexOf('<h2 id="deref-methods-')
  const members=[...main.matchAll(member)]
  for(let i=0; i<members.length;i++) {
    const m=members[i], end=members[i+1]?.index ?? main.length
    const block=main.slice(m.index,end)
    const next=block.search(/<h2 id="[^"]+" class="[^"]*section-header"|<section id="impl-|<section id="[^"]+" class="[^"]*trait-impl"/)
    output.push(record(slug+'#'+m[1],next<0?block:block.slice(0,next),false,deref>=0&&m.index>deref?'d':''))
  }
  // Implementations have their own stabilization dates. Keep the declarations
  // with their owner, separate from inherent methods and their dates.
  const impls=[]
  let current
  for (const m of main.matchAll(/<section id="[^"]+" class="(impl|[^"]*trait-impl)">(.*?)<\/section>/gs)) {
    const signature=m[2].match(/<h[34] class="code-header">(.*?)<\/h[34]>/s)?.[1]
    const value=signature && plain(signature)
    if(m[1]==='impl') {
      current=value?.includes(' for ') ? [value,m[2].match(attrs)?.[1]??''] : null
      if(current) impls.push(current)
    } else if(current && value) {
      (current[2]??=[]).push(value)
    }
  }
  if (impls.length) page.detail.impl=impls
  const reexports = main.match(/<dl class="item-table reexports">(.*?)<\/dl>/s)?.[1]
  if(reexports)page.detail.exports=Array.from(reexports.matchAll(/<dt[^>]*>(.*?)<\/dt>/gs),m=>plain(m[1]))
  return output
}
