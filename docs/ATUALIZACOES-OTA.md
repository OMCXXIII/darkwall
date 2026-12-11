# DarkWall — fluxo de atualização e desenvolvimento

## Canais e responsabilidades

- **main:** interface, catálogo, CSS, HTML e JavaScript do site. Essas alterações são empacotadas em `darkwall-web.zip` e podem chegar ao aplicativo por OTA.
- **app-android:** integração Android/Capacitor, Java nativo, permissões, serviços, dependências e configuração de build. Mudanças nativas exigem um novo APK assinado.

## Como o aplicativo recebe atualizações

1. O GitHub Actions monta o aplicativo usando o conteúdo de `main` e a camada Android de `app-android`.
2. O build publica o APK, o pacote web OTA e `darkwall-ota.json` na Release.
3. O manifesto informa versão, canal, versão nativa mínima, URL do pacote e SHA-256.
4. O aplicativo consulta a Release, valida o manifesto e compara a versão instalada.
5. Se a mudança for apenas web, o Capacitor Updater baixa o ZIP, verifica o SHA-256 e agenda a ativação para o próximo retorno/abertura do app.
6. `notifyAppReady` confirma que o pacote iniciou. Se a inicialização falhar, o updater pode voltar ao último pacote funcional.
7. Se o manifesto indicar mudança nativa, o app solicita a instalação do APK. O Android exige confirmação do usuário para instalar esse APK.

## Canal atual

- Canal ativo: `development`.
- Distribuição: GitHub Releases.
- Atualizações OTA: HTML, CSS, JavaScript e demais arquivos web incluídos no ZIP.
- Atualizações nativas: APK assinado.

O Supabase continua responsável pelos dados, autenticação e Storage do DarkWall. Não foi criada uma tabela de versões porque, nesta etapa, o manifesto e o histórico das publicações ficam nas Releases do GitHub; isso evita adicionar uma dependência de banco/RLS ao mecanismo de atualização.

## Diagnóstico

O aplicativo registra eventos recentes de atualização no armazenamento local. Para inspecionar pelo contexto JavaScript do app:

- `window.dwCheckOta()`: solicita uma verificação manual.
- `window.dwOtaLogs()`: retorna o histórico local de eventos OTA.

## Como classificar uma entrega

- **Implementado:** código alterado no repositório.
- **Compilado:** build concluído no GitHub Actions.
- **Publicado:** APK/pacote disponível na Release.
- **Atualizado no dispositivo:** pacote aplicado no aparelho.
- **Testado e validado:** comportamento confirmado em dispositivo Android real.

Não considerar uma entrega validada apenas porque o código foi commitado ou compilado.
