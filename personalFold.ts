export {ChevronDown as FoldChevron} from 'lucide-react'
const folds=new Map<string,boolean>()
export function foldOpen(key:string){return folds.get(key)??false}
export function rememberFold(key:string,open:boolean){folds.set(key,open)}
