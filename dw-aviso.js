/* DarkWall · botão discreto do app Android; a explicação abre ao tocar e o download só libera com o aceite */
(function(){
if(window.Capacitor)return;
var APK='https://github.com/OMCXXIII/darkwall/releases/latest/download/darkwall.apk';
var view=document.getElementById('view');if(!view)return;

var wrap=document.createElement('div');
wrap.id='dwapp-wrap';
wrap.innerHTML='<button type="button" class="chip" aria-haspopup="dialog">📱 Baixar app Android</button><button type="button" class="chip" id="dwpartner-entry" aria-label="Parceiros">◈ Parceiros</button><div id="dwpartner-note" role="note">Ganhe até 30% de comissão por venda de wallpaper</div>';
view.parentNode.insertBefore(wrap,view);
wrap.querySelector('#dwpartner-entry').addEventListener('click',function(){window.dispatchEvent(new CustomEvent('dw:partners'))});

var bg=document.createElement('div');
bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-labelledby','dwapt');
bg.style.cssText='position:fixed;inset:0;z-index:60;display:none;overflow:auto;padding:16px;background:rgba(4,5,8,.9)';
bg.innerHTML='<div class="panel" style="max-width:360px;margin:8vh auto 0">'
+'<b id="dwapt">App DarkWall para Android</b>'
+'<p class="sub" style="margin:10px 0">Para o wallpaper animado continuar se mexendo no fundo do celular, use o nosso app. O site sozinho não consegue aplicar esse fundo animado.</p>'
+'<p class="sub">O app está em fase de teste e ainda não é oficial: é distribuído fora da Play Store, só funciona em Android e pode ter falhas. O Android vai pedir permissão para instalar.</p>'
+'<p class="sub">Depois de baixar, abra o arquivo darkwall.apk e siga a confirmação de instalação do Android.</p>'
+'<label style="display:flex;gap:8px;align-items:flex-start;margin:12px 0"><input type="checkbox" id="dwapok" style="width:20px;height:20px;margin:0;flex:none"> <span>Li e concordo em instalar um app em fase de teste.</span></label>'
+'<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn gold" id="dwapgo" disabled>Baixar</button><button type="button" class="btn" id="dwapx">Fechar</button></div></div>';
document.body.appendChild(bg);

var abre=wrap.firstChild,ok=bg.querySelector('#dwapok'),go=bg.querySelector('#dwapgo'),x=bg.querySelector('#dwapx');
function marca(){go.disabled=!ok.checked;go.style.opacity=ok.checked?'1':'.45'}
function fecha(){bg.style.display='none';abre.focus()}
abre.onclick=function(){ok.checked=false;marca();bg.style.display='block';x.focus()};
ok.onchange=marca;
x.onclick=fecha;
bg.onclick=function(e){if(e.target===bg)fecha()};
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&bg.style.display==='block')fecha()});
go.onclick=function(){if(!ok.checked)return;location.href=APK;fecha()};
marca();
})();
