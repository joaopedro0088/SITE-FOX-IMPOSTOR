# Fox Impostor 2.0 - Guia de Instalação e GitHub

Se você baixou os arquivos e está vendo uma tela branca, siga este guia para rodar o jogo corretamente.

## 🚀 Como rodar no seu computador (Local)

Para rodar este projeto, você precisa do **Node.js** instalado.

1.  Abra a pasta do projeto no seu terminal (ou VS Code).
2.  Instale as dependências:
    ```bash
    npm install
    ```
3.  Inicie o servidor de testes:
    ```bash
    npm run dev
    ```
4.  O terminal vai te dar um link (ex: `http://localhost:3000`). Abra esse link no navegador.

---

## 🌐 Como colocar no GitHub Pages (Executar no GitHub)

Para que o jogo funcione no link do GitHub sem tela branca:

1.  Crie um novo repositório no seu GitHub.
2.  Suba os arquivos para lá.
3.  No terminal da pasta do seu projeto, instale o pacote de deploy:
    ```bash
    npm install gh-pages --save-dev
    ```
4.  Abra o arquivo `package.json` e adicione estas linhas dentro de `"scripts"`:
    ```json
    "predeploy": "npm run build",
    "deploy": "gh-pages -d dist"
    ```
5.  No terminal, execute o comando:
    ```bash
    npm run deploy
    ```
6.  Vá em **Settings > Pages** no seu repositório do GitHub e mude a branch para `gh-pages`.

---

## 🛠️ Por que a tela ficava branca?
Apps modernos como este usam arquivos `.tsx` e bibliotecas que o navegador não entende diretamente. Eles precisam passar por um processo chamado **Build** (comando `npm run build`), que transforma tudo em arquivos simples de site (`.html`, `.css`, `.js`) que ficam dentro da pasta `dist`.

Ao usar o GitHub Pages seguindo os passos acima, esse processo acontece automaticamente!
