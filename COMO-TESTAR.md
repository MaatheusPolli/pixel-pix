# Como testar o PixelPix — passo a passo detalhado

> Arquivo pessoal, só pra você (Matheus) seguir e testar o projeto. Não faz
> parte do produto e não deve ir pro GitHub (já está no `.gitignore`).

---

## 0. Antes de começar — o que você precisa ter instalado

Abra um terminal (PowerShell, no seu caso) e rode cada comando abaixo pra
conferir:

| Ferramenta  | Comando para checar | O que esperar                                                                                                             |
| ----------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Node.js 20+ | `node -v`           | Algo como `v20.x.x` ou mais novo. Se der erro "comando não reconhecido", o Node não está instalado — baixe em nodejs.org. |
| pnpm        | `pnpm -v`           | Um número de versão (ex.: `9.15.9`). Se der erro, instale com `npm install -g pnpm`.                                      |

Se os dois comandos acima funcionarem e mostrarem uma versão, está tudo
pronto pra seguir.

---

## 1. Baixando as dependências (só precisa fazer isso 1x, ou quando mudar algo)

No terminal, navegue até a pasta do projeto e rode:

```bash
cd "D:\Estudos - Cursos\Projetos Claude\pixel-pix"
pnpm install
```

**O que esperar:** o terminal mostra uma lista de pacotes sendo baixados e
termina com uma linha do tipo `Done in Xs using pnpm vX.X.X`. Isso cria as
pastas `node_modules` (uma na raiz, uma em `apps/web`, uma em
`packages/core`) — são as dependências do projeto, pesadas (~200-300 MB no
total) e 100% descartáveis/reconstruíveis a qualquer momento rodando esse
mesmo comando de novo.

**Se der erro aqui:** confira se está exatamente dentro da pasta `pixel-pix`
(rode `pnpm -v` pra confirmar que o pnpm responde) e se tem internet.

---

## 2. Compilando a biblioteca (`@pixelpix/core`)

```bash
pnpm build
```

**Por que esse passo é obrigatório antes de rodar o app:** o `apps/web`
importa a biblioteca `@pixelpix/core` como se fosse um pacote instalado
(`import { buildPixPayload } from '@pixelpix/core'`), e essa importação só
funciona depois que a lib foi compilada pro formato final (pasta `dist/`
dentro de `packages/core`). Se pular esse passo, o `pnpm dev` do próximo
passo vai dar erro de "módulo não encontrado".

**O que esperar:** o terminal mostra a compilação da lib (`tsup`) e depois
do app web (`vite build`), terminando com algo como:

```
apps/web build: ✓ built in 1.0s
apps/web build: Done
```

Se aparecer qualquer linha vermelha com "error" ou "failed", pare e me
chame antes de continuar — algo quebrou.

---

## 3. Rodando o app pra testar de verdade

```bash
pnpm dev
```

**O que esperar:** o terminal fica "preso" rodando (não volta o prompt) e
mostra algo como:

```
  VITE v6.4.3  ready in 400 ms

  ➜  Local:   http://localhost:5173/
```

Copie esse endereço (`http://localhost:5173`) e cole no navegador. A
página do PixelPix deve abrir imediatamente — um formulário com os campos
"Chave Pix", "Nome do recebedor", "Cidade", "Valor (R$)", "Identificador
(txid)" e "Descrição", e um espaço em branco à direita (onde o QR Code vai
aparecer).

Não tem login, não tem banco de dados, não tem nada rodando "na nuvem" —
é tudo local, na sua máquina. Pra parar o servidor depois, volte no
terminal e aperte `Ctrl+C`.

**Se a porta 5173 já estiver em uso** (mensagem de erro tipo "Port 5173 is
already in use" ou "EADDRINUSE"): provavelmente você já tem outro `pnpm
dev` rodando em outro terminal — feche o outro, ou rode `pnpm dev -- --port
5174` pra usar outra porta.

---

## 4. Roteiro de teste do formulário (passo a passo, com exemplos prontos)

Siga nessa ordem, uma seção de cada vez.

### 4.1 — Caminho feliz (tudo certo)

Preencha exatamente assim e observe o QR Code aparecer no painel da
direita, em tempo real, conforme você digita:

| Campo                | O que digitar       |
| -------------------- | ------------------- |
| Chave Pix            | `teste@exemplo.com` |
| Nome do recebedor    | `Fulano de Tal`     |
| Cidade               | `SAO PAULO`         |
| Valor (R$)           | `99,90`             |
| Identificador (txid) | `PEDIDO123`         |
| Descrição            | `Compra teste`      |

**Resultado esperado:** assim que "Chave Pix", "Nome do recebedor" e
"Cidade" estiverem preenchidos (os 3 únicos campos obrigatórios — os
outros são opcionais), o QR Code aparece automaticamente. Abaixo dele
aparece um botão **"Copiar código Pix"** e o texto bruto do payload gerado
(uma sequência longa começando com `000201...`).

### 4.2 — Testando outros tipos de chave

Apague o campo "Chave Pix" e tente, um de cada vez (o tipo é detectado
sozinho, sem precisar escolher nada):

- `529.982.247-25` → um CPF válido (de teste, número que bate no cálculo
  do dígito verificador — não pertence a ninguém real).
- `11999999999` → um telefone (sem precisar digitar o `+55`).
- `123e4567-e12b-12d1-a456-426655440000` → uma chave aleatória (formato
  UUID).

Em todos os casos o QR Code deve continuar sendo gerado normalmente — só
muda o tipo de chave detectado internamente.

### 4.3 — Testando formatos de valor diferentes

No campo "Valor (R$)", teste os dois formatos abaixo — os dois devem
funcionar igual (o app entende vírgula decimal e ponto de milhar, do jeito
que a gente escreve dinheiro no Brasil):

- `99,90`
- `1.500,00`

### 4.4 — Testando a validação de erro (de propósito, pra quebrar)

Essa parte é pra confirmar que o app **avisa** em vez de travar quando
você erra algo:

| O que fazer                                                       | O que deve acontecer                                                    |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Apagar o campo "Chave Pix" e clicar em outro campo (sair do foco) | Mensagem de erro embaixo do campo, tipo "Chave Pix é obrigatória"       |
| Digitar `abc` na Chave Pix                                        | Erro de "chave inválida"                                                |
| Digitar `529.982.247-26` (CPF com o último dígito trocado)        | Erro — o dígito verificador não bate                                    |
| Digitar `abc` no campo "Valor (R$)"                               | Erro de "valor inválido" — a página **não trava**, só mostra a mensagem |
| Digitar um nome de recebedor com mais de 25 letras                | Erro de "máximo de caracteres"                                          |

Se em qualquer um desses casos a página travar, ficar em branco, ou o
erro não aparecer, anote o que você digitou e me chama.

### 4.5 — Testando o botão de copiar

Com o QR Code gerado (qualquer um dos exemplos acima), clique em
**"Copiar código Pix"**. O texto do botão deve mudar rapidamente para
"Copiado!" e voltar ao normal depois de 2 segundos. Cole (Ctrl+V) em
qualquer lugar — bloco de notas, WhatsApp Web, etc. — pra confirmar que o
texto do payload foi realmente copiado.

### 4.6 — Confirmação final: testando com um app de banco de verdade

Esse é o teste que prova que o payload gerado é 100% válido de verdade,
não só "parece certo":

1. Gere um QR Code com seus próprios dados (ou dados fictícios, tanto faz
   pro teste).
2. Abra o app do seu banco no celular, na tela de "Pix Copia e Cola" ou
   "ler QR Code".
3. Escaneie o QR Code na tela do computador.
4. O banco deve reconhecer corretamente o nome do recebedor, a cidade e o
   valor (se preenchido) — **sem precisar finalizar o pagamento**, só
   confirmar que os dados aparecem certos na tela de confirmação do banco.
5. Cancele antes de confirmar o pagamento (a menos que você realmente
   queira pagar, é claro).

---

## 5. Rodando os testes automatizados (opcional, só se quiser ver por trás)

```bash
pnpm test              # roda todos os testes uma vez
pnpm test:coverage      # roda os testes e mostra a % de cobertura
```

**O que esperar:** o terminal mostra `Test Files  6 passed (6)` e
`Tests  54 passed (54)`, seguido de uma tabela de cobertura — o número
`All files` deve estar acima de 96%. Isso já roda sozinho, não precisa
mexer em nada, é só pra você ver que a suíte de testes realmente passa.

---

## 6. Comandos extras do dia a dia (se quiser mexer no código depois)

```bash
pnpm lint          # confere se o código segue o padrão definido
pnpm typecheck     # confere os tipos do TypeScript
pnpm format        # arruma a formatação automaticamente (Prettier)
pnpm build         # builda tudo de novo (lib + app), pra conferir que fecha sem erro
```

---

## 7. Problemas comuns (troubleshooting)

| Sintoma                                                        | Causa provável                                                                                                          | Solução                                                                                                                                     |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm: comando não encontrado`                                 | pnpm não instalado ou não no PATH                                                                                       | `npm install -g pnpm`, feche e reabra o terminal                                                                                            |
| App abre em branco / erro "Cannot find module @pixelpix/core"  | Esqueceu de rodar `pnpm build` antes do `pnpm dev`                                                                      | Rode `pnpm build` e depois `pnpm dev` de novo                                                                                               |
| Porta 5173 já em uso                                           | Outro `pnpm dev` já está rodando em outro terminal                                                                      | Feche o outro terminal, ou use `pnpm dev -- --port 5174`                                                                                    |
| `pnpm install` trava ou dá timeout                             | Sem internet, ou proxy/firewall bloqueando o registro npm                                                               | Confira a conexão; se estiver numa rede corporativa, pode ser bloqueio de proxy                                                             |
| Botão "Copiar" não funciona / mostra "Não foi possível copiar" | O navegador negou permissão de área de transferência (acontece às vezes em abas não focadas, ou em contextos sem HTTPS) | Clique na página primeiro pra garantir que ela está em foco, e tente de novo — ou copie manualmente selecionando o texto do payload exibido |

---

## 8. O que NÃO subir pro GitHub

Isso já está no `.gitignore` do projeto (o Git ignora automaticamente com
`git add .`), mas registrado aqui pro porquê e pra conferência manual
antes do primeiro commit:

- **`node_modules/`** (raiz, `apps/web/`, `packages/core/`) — dependências
  baixadas pelo pnpm. Pesado, 100% reconstruível com `pnpm install`.
- **`dist/`** (`apps/web/`, `packages/core/`) — resultado do build
  (`pnpm build`). Reconstruível a qualquer momento.
- **`coverage/`** (`packages/core/`) — relatório de testes gerado
  automaticamente, sem valor fora da sua máquina.
- **`.env` / `.env.*`** — reservado pra variáveis de ambiente/segredos.
  O projeto não usa nenhum hoje, mas se um dia usar (uma chave de API,
  por exemplo), esse é o arquivo que nunca pode ir pro GitHub.
- **`*.log`** — log de execução, sem utilidade fora da sua máquina.
- **Este arquivo (`COMO-TESTAR.md`)** e o **`publicação-linkedin.md`** —
  são anotações suas, não fazem parte do produto. Já estão listados no
  `.gitignore`.

Antes do primeiro commit, rode `git status` e confira: se aparecer
`node_modules`, `dist` ou `coverage` na lista do que será adicionado, o
`.gitignore` não está sendo respeitado — pare e me chame antes de
commitar.

**Lembrete:** a pasta `GITHUB/` na raiz do projeto já tem uma cópia
pronta, só com os arquivos aprovados pra subir — é ela que deve ir pro
repositório, não a pasta raiz inteira.

---

## Checklist rápido (marque conforme for testando)

- [ ] `node -v` e `pnpm -v` respondem com uma versão
- [ ] `pnpm install` terminou sem erro
- [ ] `pnpm build` terminou sem erro
- [ ] `pnpm dev` abriu o app em `http://localhost:5173`
- [ ] Caminho feliz (seção 4.1) gerou o QR Code
- [ ] Testei pelo menos 2 tipos de chave diferentes (seção 4.2)
- [ ] Testei valor com vírgula e com ponto de milhar (seção 4.3)
- [ ] Testei os erros de propósito e nenhum travou a página (seção 4.4)
- [ ] Botão de copiar funcionou (seção 4.5)
- [ ] Escaneei com o app do banco e os dados bateram (seção 4.6)
- [ ] `pnpm test:coverage` passou com cobertura acima de 90%
