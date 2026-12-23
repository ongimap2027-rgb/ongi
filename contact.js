'use strict';

// Keep the mailto link and selectable address usable without clipboard access.
for(const button of document.querySelectorAll('.copy-email')){
 const row=button.parentElement;
 const email=row.querySelector('.email-address');
 const status=row.querySelector('.copy-status');
 button.hidden=false;
 let timeout;
 button.addEventListener('click',async()=>{
  clearTimeout(timeout);
  try{
   await navigator.clipboard.writeText(email.textContent.trim());
   status.textContent='이메일 주소를 복사했어요.';
  }catch{
   const range=document.createRange();
   range.selectNodeContents(email);
   const selection=window.getSelection();
   selection.removeAllRanges();
   selection.addRange(range);
   status.textContent='선택된 이메일 주소를 복사해 주세요.';
  }
  timeout=setTimeout(()=>{status.textContent=''},4000);
 });
}
