# Xadrez Review

Jogue contra o Stockfish, salve suas partidas na sua conta e revise com análise do motor.

## Estrutura
```
index.html        página
css/style.css     estilos
js/config.js      URL e anon key do Supabase
js/db.js          auth e partidas (Supabase)
js/engine.js      Stockfish (Web Worker)
js/review.js      análise e classificação dos lances
js/board.js       tabuleiro e gráfico
js/main.js        fluxo da aplicação
schema.sql        tabela + RLS (cada usuário vê só as suas partidas)
```

## Configuração
1. Supabase: crie o projeto, rode `schema.sql` no SQL Editor.
2. Authentication > Providers: deixe Email ativo (desative "Confirm email" para testar rápido).
3. Edite `js/config.js` com a Project URL e a anon key.
4. Rode local (módulos ES exigem servidor): `npx serve .`
5. GitHub: `git init && git add . && git commit -m "xadrez" && git push` e ative Pages (branch main).
   Em Authentication > URL Configuration, adicione a URL do Pages.
