/* DarkWall · aviso e download do app Android (só no site; não aparece dentro do app) */
(function(){
if(window.Capacitor)return;
var APK='https://github.com/OMCXXIII/darkwall/releases/latest/download/darkwall.apk';
var view=document.getElementById('view');if(!view)return;
var box=document.createElement('section');
box.className='panel';
box.setAttribute('aria-label','App DarkWall para Android');
box.innerHTML='<b>📱 App DarkWall para Android (versão de teste)</b>'
+'<p class="sub" style="margin:8px 0">Para o wallpaper animado continuar se mexendo no fundo do celular, use o nosso app. O site sozinho não consegue aplicar esse fundo animado.</p>'
+'<p class="sub">O app ainda não é oficial: é distribuído fora da Play Store, só funciona em Android e pode ter falhas. O Android vai pedir permissão para instalar.</p>'
+'<p class="sub">As regras são as mesmas do site: itens grátis são liberados ao compartilhar e itens premium são pagos, com o desconto de compartilhamento quando estiver ativo. A compra e o login dentro do app ainda estão em ajuste.</p>'
+'<a class="btn gold" href="'+APK+'" rel="noopener" style="display:inline-block;text-decoration:none">Baixar app para Android (APK)</a>';
view.parentNode.insertBefore(box,view);
})();
