# Tech 2D

Site principal da comunidade Tech 2D. A navegação entre as áreas fica no topo de cada página. [Agenda](https://tech-2d.github.io/web/) · [Professores](https://tech-2d.github.io/web/professores/) · [Notas](https://tech-2d.github.io/web/notas/) · [Kanban](https://tech-2d.github.io/web/#kanban)

O [perfil](https://tech-2d.github.io/web/perfil/) tem uma página própria para editar os dados pessoais e consultar a comunidade. O ícone de perfil no cabeçalho abre essa rota em todas as áreas.

Ao navegar pelo teclado, pressione Tab para encontrar **Ir para o conteúdo** no cabeçalho. Nas telas de Agenda e Professores, **Tentar novamente** refaz a consulta quando o carregamento inicial falha.

Todas as áreas exigem login. O cadastro exige nome e sobrenome, uma turma do catálogo, e-mail e senha. A turma é vinculada à conta durante o cadastro. O domínio permitido fica em um secret privado do backend. Endereços recusados recebem uma mensagem genérica, sem informar a regra. Login e recuperação continuam aceitando as contas existentes.

O perfil só aparece na comunidade depois de publicado com nome e sobrenome e turma vinculada. A pessoa pode abrir o próprio perfil mesmo que ainda precise completar os dados.

Pedidos de troca de turma aparecem em Administração → Turmas e acessos → Trocas de turma. Enquanto houver pedidos, o cabeçalho e a navegação do painel sinalizam pendências.

Abra o painel pelo cabeçalho após entrar com uma conta autorizada. Cada seção tem um endereço direto que pode ser copiado, aberto em outra aba ou recarregado. As permissões de cada seção são verificadas na aplicação e na API.

Use `confirmAction` para pedir confirmação no portal e `PortalDialog` quando o diálogo precisar mostrar o andamento ou o erro da própria ação. A navegação iniciada pelos links do portal usa a mesma confirmação quando a fila de gravação tem envios pendentes. Ao fechar ou recarregar pela interface do navegador, a fila em memória pode ser perdida.

Consulte [a estrutura e a transição dos links antigos](docs/unificacao-site.md). Um único `npm run build` gera todo o site: `/` abre a agenda, `/professores/` abre os horários e `/notas/` abre a calculadora de notas.

A calculadora de notas foi criada por Arakaki e integrada a partir de `Tech-2D/pegaki`. Sua [licença MIT](docs/pegaki/LICENSE) e [documentação original](docs/pegaki/README.md) estão preservadas. O código fica em `src/pegaki/`, incluindo os testes de cálculo e leitura do boletim. A página **Minhas notas** abre na turma padrão do portal e usa as disciplinas de sua grade. As notas são salvas automaticamente no caderno da conta por ano letivo. A importação das notas locais é explícita e os PDFs continuam no dispositivo.

A área de Notas usa a paleta do site e as preferências `agenda:theme` e `agenda:neon`. O menu do portal dá acesso às configurações de aparência e acessibilidade.

Em **Notas → Análise**, o aluno acompanha o ano letivo selecionado, compara as médias dos semestres e vê as disciplinas que pedem mais atenção. A média anual geral reúne as médias anuais do boletim. Ela e a variação média consideram as disciplinas com os dois semestres preenchidos.

## Arquitetura

- **Frontend:** React, TypeScript, Vite e Tailwind, publicado no GitHub Pages.
- **Login:** Firebase Authentication (projeto `d-tech-8555e`). O Firebase não guarda mais os dados do site.
- **Dados:** API [Tech-2D/api](https://github.com/Tech-2D/api) no Cloudflare Workers, com PostgreSQL. O endereço fica em [`src/apiBase.ts`](src/apiBase.ts). O modelo de dados está documentado em [Tech-2D/database](https://tech-2d.github.io/database/).
- **Anexos, perfis, resumo semanal e recuperação de senha:** serviços do [Tech-2D/auth-email](https://github.com/Tech-2D/auth-email) na Vercel. O cadastro usa o Worker `tech-2d-consultas`.

O site ainda usa funções no formato do Firestore (`doc`, `collection`, `onSnapshot`), mas [`src/dataClient.ts`](src/dataClient.ts) envia todas as leituras e gravações para `POST /api/data`. O SDK do Firestore não é carregado.

O histórico da migração do Firestore para o PostgreSQL está em [docs/historico](docs/historico/README.md).

## Kanban

Use **Selecionar** para marcar cartões e mover ou excluir o grupo. Você pode arrastar pelo cartão ou pelo controle de seleção. Dois cliques também pegam o cartão para soltar com outro clique. A lixeira aparece durante o arraste e pede confirmação antes de excluir.

No Assistente, peça seus cartões do Meu Kanban ou faça consultas da Agenda, do Kanban e do Cadê o Professor na mesma mensagem.

As novas respostas do D2 aparecem com efeito de digitação, incluindo listas e notas. Com movimento reduzido, o texto completo aparece de imediato.

## Agenda da turma

Calendário mensal com tarefas, lições, trabalhos e eventos por turma. Representantes e o superadministrador criam, editam e excluem atividades.

Passe o mouse sobre um dia com atividades (ou foque nele pelo teclado) para ler o conteúdo completo sem sair do calendário. No celular, toque no dia para abrir os detalhes.

Depois de entrar como representante ou superadministrador, abra um dia no calendário e clique em **Editar atividade**. O representante pode alterar atividades da própria turma, inclusive as publicadas por outro representante da mesma turma. Somente o superadministrador pode editar outras turmas e eventos gerais. Ao salvar, a tela volta ao calendário. Editar uma ocorrência semanal não modifica o modelo das próximas semanas.

Na administração, a seção **Professores** permite ao superadministrador criar, editar e excluir aulas em **Grade de horários**, ou importar a grade em **Importar horários por JSON**. A grade abrange todas as turmas, incluindo as que ainda não têm Agenda. Para gerar esse JSON a partir da planilha da escola, use `scripts/generate-schedules.py`.

O menu do painel agrupa as opções em seções recolhíveis. Os contadores mostram pendências mesmo com a seção fechada. O seletor de turma fica no cabeçalho das telas que usam esse filtro. No celular, use **Áreas do painel** para trocar de tela.

Em **Administração → Portal → Assistente D2**, superadministradores acompanham o volume diário, o ranking de contas e o limite diário de mensagens. O ranking reúne registros por conta a partir da ativação da métrica. As mudanças de limite valem para novas mensagens e seguem o dia de Brasília. A especificação fica em [Tech-2D/api](https://github.com/Tech-2D/api/tree/main/specs/painel-assistente-d2).

Para virar representante, a pessoa entra em **Sou representante > Solicitar acesso**, informa e-mail e turma e guarda o código da solicitação. O superadministrador aprova ou recusa na aba **Representantes**.

> **Atenção:** sem confirmação por e-mail, quem souber um endereço aprovado pode cadastrar uma senha para esse endereço antes do titular. Aprove solicitações somente quando você conhece e confia em quem as enviou.

### Tarefas que se repetem

Na área do representante, marque **Repetir toda semana** ao cadastrar uma atividade. A data escolhida vira a primeira ocorrência; o campo **Repetir até** é opcional. A aba **Repetições** mostra os agendamentos da turma e permite pausá-los, reativá-los ou excluí-los. Excluir encerra a série e remove imediatamente as ocorrências de hoje em diante, preservando o histórico anterior. O modelo fica marcado como excluído, sem opção de reativar; se a limpeza falhar, ele permanece pausado na lista para uma nova tentativa. Cada ocorrência pode ser editada individualmente em **Atividades**, mas o modelo semanal permanece igual.

As ocorrências são criadas pela API, acionada a cada seis horas pelo repositório privado [`Tech-2D/agenda-recorrencias`](https://github.com/Tech-2D/agenda-recorrencias). Ela gera até oito semanas à frente e não duplica atividades.

### Expurgo de atividades antigas

Na aba **Expurgo**, o representante define um prazo de 30 a 730 dias para a própria turma ou mantém a limpeza desligada. A regra abrange tarefas, lições, trabalhos, provas e eventos da turma; eventos gerais e outras turmas não são afetados. A tela mostra uma estimativa das atividades que já se enquadram no prazo e pede confirmação para ativar. Toda regra nova ou alterada espera 24 horas antes da primeira exclusão.

A exclusão é feita pela API, acionada diariamente pelo repositório privado [`Tech-2D/agenda-expurgo`](https://github.com/Tech-2D/agenda-expurgo). A API remove os anexos do R2 antes de excluir a atividade. Não há cópia de segurança da atividade expurgada.

### Anexos

O formulário pode anexar até cinco PDF, DOCX, PPTX, ZIP ou imagens de até 50 MB cada. Os arquivos ficam no bucket R2 privado `tech-2d-agenda`; a atividade guarda apenas os metadados. Somente o representante da turma ou o superadministrador pode enviar e remover anexos. Anexos de repetições ainda não são suportados. ZIPs não são descompactados no servidor. A interface só aparece com `VITE_ATTACHMENTS_ENABLED=true`.

### Quadro de avisos

A Agenda lê os avisos da turma em `GET /api/catalog/notices?class=…`. Representantes gerenciam os avisos da própria turma e superadministradores podem gerenciar os de qualquer turma. O e-mail do autor fica restrito à área administrativa. Cada publicação expira em sete dias.

### Período de recuperação

Em **Administração → Agenda da turma → Recuperação**, administradores gerais podem editar a grade e importar horários de um Excel `.xlsx` ou JSON. A primeira linha da planilha deve conter **Data**, **Início**, **Fim** e **Matéria**. **Turma**, **Professor** e **Local** são opcionais. Use os nomes de matérias e turmas do catálogo da Agenda. O painel mostra um exemplo de JSON e permite revisar a grade antes de salvar.

A grade aceita mais de 200 horários. O arquivo deve ter até 1 MB. Informe **Tipo** como Aula ou Prova no Excel ou use `"kind": "exam"` no JSON. O sufixo ` (Prova)` também funciona nos arquivos existentes.

Depois de salvar os horários, informe a duração de 1 a 90 dias e clique em **Ativar recuperação**. Durante a vigência, **Professores** oferece as visualizações **Recuperação** e **Grade regular**. Na recuperação, a grade organiza dias e horários e pode ser alternada com a lista. Ambas permitem buscar por professor, matéria, turma ou local e filtrar as provas. A Agenda continua exibindo o calendário e oferece um atalho para Professores. [Especificação do modo de recuperação](https://github.com/Tech-2D/api/tree/main/specs/modo-recuperacao)

### Análise por conta

Em **Administração → Turmas e acessos → Contas de usuários**, selecione **Ver análise** em uma conta para consultar a turma, as permissões, a situação do acesso e a atividade registrada em 7 ou 30 dias. [Especificação da análise por conta](https://github.com/Tech-2D/api/tree/main/specs/analise-conta)

### Fechamento da Agenda

Em **Administração → Manutenção → Fechamento da Agenda**, administradores gerais podem **Desativar Agenda** ou **Reativar Agenda**. Quando desativada, a Agenda sai do cabeçalho e quem abrir seu endereço é encaminhado para Notas. As atividades ficam salvas e as outras áreas continuam disponíveis.

Em **Resumos semanais por e-mail**, escolha os dias de pausa ou retome os envios antes do prazo. A pausa é independente do fechamento da Agenda e preserva as preferências individuais. O envio volta no próximo horário programado após o fim da pausa.

### Disponibilidade de Professores

Em **Administração → Professores → Disponibilidade**, administradores gerais podem desativar ou reativar a página. Quando desativada, ela some da navegação e o link direto exibe um aviso. Os horários ficam disponíveis para edição no painel. O período de recuperação tem controle próprio.

### Limpeza de virada de ano

Em **Administração → Manutenção → Virada de ano**, administradores gerais podem revisar a limpeza das atividades, repetições, anexos vinculados e acessos de representantes. A ação é definitiva e exige a frase de confirmação e a senha da conta. Se a Agenda mudar após a prévia, revise as contagens novamente. [Especificação da limpeza](https://github.com/Tech-2D/api/tree/main/specs/limpeza-ano-letivo)

### Turma vinculada ao perfil

Antes de abrir o calendário, alunos e representantes confirmam uma turma do catálogo. A Agenda mostra somente as atividades dessa turma. Em **Perfil → Minha turma → Gerenciar vínculo**, a pessoa pode trocar de turma depois de 30 dias ou pedir uma correção. Administradores gerais mantêm o seletor de turmas, a comparação e as atividades gerais. Eles revisam pedidos em **Administração → Turmas e acessos → Trocas de turma**. [Especificação do vínculo](https://github.com/Tech-2D/api/tree/main/specs/vinculo-turma)

A Agenda aguarda a sessão, as permissões e o vínculo aplicáveis antes de abrir a tela definitiva. Professores verifica a recuperação antes de escolher a grade inicial e Notas usa a turma confirmada da conta. Rascunhos do Kanban só são exibidos depois que a API confirma o acesso. Ao restaurar uma página pelo histórico do navegador, o portal recarrega e verifica a sessão.

## Rodar localmente

O [AGENTS.md](AGENTS.md) descreve o fluxo de desenvolvimento por tarefa e indica onde encontrar o índice do ecossistema.

Use Node.js 22 ou mais recente.

```bash
npm ci
npm run dev
```

O site usa a API de produção. Ela só libera CORS para `https://tech-2d.github.io`, então, em desenvolvimento, crie um `.env.local` (baseado em `.env.example`) com:

```
VITE_API_URL=/tech2d-api
```

O proxy de `vite.config.ts` repassa essas chamadas ao Worker. As leituras funcionam com a sua conta. As gravações continuam exigindo a origem do site publicado e são recusadas em desenvolvimento.

O `.env.local` também pode sobrescrever a configuração pública do Firebase, já embutida em `src/firebase.ts`. Variáveis `VITE_*` vão para o JavaScript público: nunca coloque senhas ou chaves privadas nelas.

## Configuração da publicação

O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) testa, verifica e publica o site no GitHub Pages a cada push na `main`. Em **Settings > Pages**, a fonte deve ser **GitHub Actions**.

| Nome | Tipo | Uso |
| --- | --- | --- |
| `VITE_FIREBASE_*` | Secret | Configuração pública do Firebase (opcional; há valores padrão em `src/firebase.ts`) |
| `VITE_PASSWORD_RESET_API_URL` | Secret | Endpoint de recuperação de senha do auth-email |
| `VITE_ATTACHMENTS_ENABLED` | Variável | `true` mostra os anexos de atividades |
| `VITE_PEGAKI_CLOUD_GRADES` | Variável | `true` salva as notas na conta |
| `VITE_API_URL` | Variável | Opcional; aponta o site para outra API |

## Comandos

```bash
npm run dev        # desenvolvimento
npm run test       # testes
npm run lint       # análise estática
npm run typecheck  # checagem de tipos
npm run build      # build de produção
```

O chat permite sinalizar Gostei ou Não gostei após cada resposta. Ao avaliar, a pergunta e a resposta podem ser revisadas pela equipe com dados de contato filtrados. Para Notas e relatórios administrativos, o registro de avaliação contém somente o tipo de consulta e o voto.
