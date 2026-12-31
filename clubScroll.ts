// The tab bar has its own row. All sections scroll inside the same viewport.
export function clubScroll(){
 return document.querySelector<HTMLElement>('.club-scroll') ?? document.documentElement
}
