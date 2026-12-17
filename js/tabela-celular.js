// No celular, as tabelas .stack viram cartões: cada célula recebe o nome da coluna em data-l.
(()=>{const rotula=()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}};
rotula();new MutationObserver(rotula).observe(document,{childList:true,subtree:true})})();
