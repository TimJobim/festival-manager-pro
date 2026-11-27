# WebSARE

WebSARE é o sistema de gestão e apuração de festivais da FEQUAJUCE. Ele permite cadastrar festivais e quadrilhas, lançar notas de jurados e RPF, aplicar penalidades, consultar rankings e exportar resultados.

## Funcionalidades

- Cadastro e aprovação de usuários
- Controle de administradores e presidentes de mesa
- Gestão de festivais por ano, cidade e categoria
- Cadastro de quadrilhas
- Lançamento de notas por jurado
- Avaliação RPF
- Penalidades e destaques
- Ranking geral e por categoria
- Exportação oficial e de auditoria em Excel
- Bloqueio de alterações em festivais concluídos

## Fluxos do sistema

### Acesso e gestão de contas

```mermaid
flowchart TD
    Inicio([Início]) --> TemConta{Já tem conta?}
    TemConta -- Não --> CriarConta[Criar conta com nome, email e senha]
    CriarConta --> Entrar[Entrar no WebSARE]
    TemConta -- Sim --> Entrar
    Entrar --> Recuperar{Esqueceu a senha?}
    Recuperar -- Sim --> Email[Solicitar link de recuperação por email]
    Email --> NovaSenha[Definir nova senha]
    NovaSenha --> Entrar
    Recuperar -- Não --> Credenciais{Credenciais válidas?}
    Credenciais -- Não --> Entrar
    Credenciais -- Sim --> Perfil[Carregar perfil e permissões]
    Perfil --> Admin{É administrador?}
    Admin -- Sim --> PainelAdmin[Painel principal com recursos de administração]
    Admin -- Não --> Aprovado{Conta aprovada?}
    Aprovado -- Sim --> PainelUsuario[Painel principal]
    Aprovado -- Não --> Espera[Aguardar aprovação]
    Espera --> Revisao[Administrador analisa a conta]
    Revisao --> Decisao{Aprovada?}
    Decisao -- Não --> Espera
    Decisao -- Sim --> PainelUsuario
    PainelAdmin --> Gerenciar[Gerenciar usuários]
    Gerenciar --> Acoes[Aprovar ou suspender; alterar permissões; ou excluir conta]
    Acoes --> Auditoria[Registrar ação no histórico de auditoria]
    PainelUsuario --> Fim([Fim])
```

### Gestão e apuração de um festival

```mermaid
flowchart TD
    Painel[Painel principal] --> Escolha{Novo ou existente?}
    Escolha -- Novo --> Cadastro[Cadastrar nome, cidade, categoria e datas]
    Cadastro --> Festival[Festival]
    Escolha -- Existente --> Festival
    Festival --> Bloqueado{Festival travado?}
    Bloqueado -- Sim --> AdminPodeEditar{Acesso de administrador?}
    AdminPodeEditar -- Não --> SomenteLeitura[Visualizar dados e acessar Classificação]
    AdminPodeEditar -- Sim --> Informacoes
    Bloqueado -- Não --> Informacoes[Conferir ou editar informações e avaliadores]
    Informacoes --> Quadrilhas[Adicionar e organizar quadrilhas]
    Quadrilhas --> Lancamento[Lançar notas por avaliador e registrar penalidades]
    Lancamento --> Conferencia[Conferir o espelho consolidado de notas]
    Conferencia --> Classificar[Calcular classificação por categoria]
    Quadrilhas --> RPF[Avaliar grupos e comissão na aba RPF]
    RPF --> SalvarRPF[Salvar avaliações RPF]
    Classificar --> Exportar{Qual arquivo gerar?}
    Classificar --> Encerrar{Administrador encerra o festival?}
    SalvarRPF --> Exportar
    Exportar -- Resultado --> Oficial[Baixar resultado oficial em Excel]
    Exportar -- Auditoria --> Auditoria[Baixar auditoria em Excel, incluindo RPF]
    Encerrar -- Sim --> Travar[Travar o festival]
    Travar --> Bloqueado
    Encerrar -- Não --> Festival
    SomenteLeitura --> Downloads[Baixar resultado ou auditoria]
```

### Ranking geral da temporada

```mermaid
flowchart TD
    A[Administrador entra no Ranking Geral] --> B[Selecionar temporada e categoria]
    B --> C[Buscar festivais da temporada]
    C --> D[Carregar notas e penalidades]
    D --> E[Calcular médias e critérios de classificação]
    E --> F[Exibir classificadas, vagas e suplentes]
    F --> G{Precisa atualizar ou exportar?}
    G -- Atualizar --> C
    G -- Exportar --> H[Baixar ranking em CSV]
    G -- Não --> I([Fim])
    H --> I
```

## Tecnologias

- React 19
- TanStack Start e TanStack Router
- Vite
- TypeScript
- Supabase
- Tailwind CSS
- Cloudflare Workers
