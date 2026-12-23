// Keep existing accounts unchanged. The dot reserves a separate namespace
// for mixed and Cyrillic names. Each allowed character fits two base36 digits.
export function loginEmail(input:string){
 const login=input.normalize('NFC').toLowerCase()
 if(!/^[a-zа-яё0-9_]{3,24}$/.test(login)) throw new Error('Invalid login')
 const local=/[а-яё]/.test(login)
  ? 'ru.'+Array.from(login,c=>c.charCodeAt(0).toString(36).padStart(2,'0')).join('')
  : login
 return local+'@members.charochka.invalid'
}
