const SUPABASE_URL = "https://bnvcwakatsazovmskhwa.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJudmN3YWthdHNhem92bXNraHdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3ODAxMzMsImV4cCI6MjExMzM1NjEzM30.xl0E2zAzt6SUDN_2QKFojj9wBZEcgTHfC81m7TwcSDY";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const WHATSAPP_PROFISSIONAL = "5544998375875";

// Horário padrão caso a profissional não tenha personalizado o dia
const HORARIOS_PADRAO = [
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00"
];

const listaServicosContainer = document.getElementById("listaServicosContainer");
const resumoServicosBox = document.getElementById("resumoServicosBox");
const resumoQtdTempo = document.getElementById("resumoQtdTempo");
const resumoValorTotal = document.getElementById("resumoValorTotal");

const form = document.getElementById("formAgendamento");
const mensagemBox = document.getElementById("mensagemBox");
const dataAgendamento = document.getElementById("dataAgendamento");
const gradeHorarios = document.getElementById("gradeHorarios");
const horarioSelecionado = document.getElementById("horarioSelecionado");
const btnConfirmar = document.getElementById("btnConfirmar");

let catalogoServicos = [];
let servicosSelecionadosIds = [];

const hoje = new Date();
const ano = hoje.getFullYear();
const mes = String(hoje.getMonth() + 1).padStart(2, "0");
const dia = String(hoje.getDate()).padStart(2, "0");
const hojeISO = `${ano}-${mes}-${dia}`;
dataAgendamento.min = hojeISO;

function somarMinutosHorario(horaStr, minutosParaSomar) {
  const [h, m] = horaStr.split(":").map(Number);
  const totalMin = h * 60 + m + minutosParaSomar;
  const novaHora = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const novoMin = String(totalMin % 60).padStart(2, "0");
  return `${novaHora}:${novoMin}`;
}

function exibirMensagem(texto, tipo) {
  mensagemBox.innerHTML = texto;
  mensagemBox.className = `mensagem ${tipo}`;
  mensagemBox.style.display = "block";
}

function esconderMensagem() {
  mensagemBox.style.display = "none";
}

function obterServicosSelecionados() {
  return servicosSelecionadosIds
    .map((id) => catalogoServicos.find((s) => s.id === id))
    .filter(Boolean);
}

function calcularBlocosNecessarios() {
  const selecionados = obterServicosSelecionados();
  if (selecionados.length === 0) return 1;
  const duracaoTotal = selecionados.reduce((acc, s) => acc + (s.duracaoMinutos || 30), 0);
  return Math.max(1, Math.ceil(duracaoTotal / 30));
}

function atualizarResumoServicos() {
  const selecionados = obterServicosSelecionados();
  if (selecionados.length === 0) {
    resumoServicosBox.style.display = "none";
    return;
  }

  const duracaoTotal = selecionados.reduce((acc, s) => acc + (s.duracaoMinutos || 30), 0);
  const valorTotal = selecionados.reduce((acc, s) => acc + Number(s.preco || 0), 0);
  const textoQtd = selecionados.length === 1 ? "1 serviço" : `${selecionados.length} serviços`;

  resumoQtdTempo.textContent = `${textoQtd} • ${duracaoTotal} min`;
  resumoValorTotal.textContent = `R$ ${valorTotal.toFixed(2).replace(".", ",")}`;
  resumoServicosBox.style.display = "flex";
}

function renderizarListaServicos() {
  listaServicosContainer.innerHTML = "";
  catalogoServicos.forEach((s) => {
    const selecionado = servicosSelecionadosIds.includes(s.id);
    const duracao = s.duracaoMinutos || 30;

    const item = document.createElement("label");
    item.className = `servico-item-card ${selecionado ? "selecionado" : ""}`;
    item.innerHTML = `
      <div class="servico-item-info">
        <input type="checkbox" value="${s.id}" ${selecionado ? "checked" : ""}>
        <div>
          <span class="servico-item-nome">${s.nome}</span>
          <small class="servico-item-duracao">${duracao} min</small>
        </div>
      </div>
      <span class="servico-item-preco">R$ ${Number(s.preco).toFixed(2).replace(".", ",")}</span>
    `;

    const checkbox = item.querySelector("input");
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        if (servicosSelecionadosIds.length >= 3) {
          checkbox.checked = false;
          exibirMensagem("Você pode selecionar no máximo 3 serviços por sessão.", "erro");
          return;
        }
        const duracaoAtual = obterServicosSelecionados().reduce((acc, item) => acc + (item.duracaoMinutos || 30), 0);
        if (duracaoAtual + duracao > 120) {
          checkbox.checked = false;
          exibirMensagem("A soma dos serviços não pode ultrapassar 2 horas (120 min) por sessão.", "erro");
          return;
        }
        esconderMensagem();
        servicosSelecionadosIds.push(s.id);
      } else {
        esconderMensagem();
        servicosSelecionadosIds = servicosSelecionadosIds.filter((id) => id !== s.id);
      }

      renderizarListaServicos();
      atualizarResumoServicos();
      if (dataAgendamento.value) {
        renderizarGradeHorarios(dataAgendamento.value);
      }
    });

    listaServicosContainer.appendChild(item);
  });
}

// 1. Carregar serviços do Supabase
async function carregarServicos() {
  try {
    const { data, error } = await sb
      .from("servicos")
      .select("*")
      .eq("ativo", true)
      .order("id", { ascending: true });

    if (error) throw error;

    catalogoServicos = data.map((s) => ({
      id: s.id,
      nome: s.nome,
      preco: s.preco,
      duracaoMinutos: s.duracao_minutos
    }));
    renderizarListaServicos();
  } catch (err) {
    listaServicosContainer.innerHTML = '<p style="color: #fca5a5; text-align: center;">Não foi possível carregar os serviços.</p>';
    exibirMensagem("Não foi possível carregar os serviços.", "erro");
  }
}

let requisicaoGradeAtual = 0;

// 2. Montar grade de horários
async function renderizarGradeHorarios(dataString) {
  const idRequisicao = ++requisicaoGradeAtual;

  gradeHorarios.innerHTML = "";
  horarioSelecionado.value = "";
  btnConfirmar.disabled = true;
  if (!dataString) return;

  try {
    // Busca disponibilidade do dia
    const { data: dispData, error: dispError } = await sb
      .from("disponibilidade_dias")
      .select("*")
      .eq("data", dataString)
      .maybeSingle();

    if (idRequisicao !== requisicaoGradeAtual) return;
    if (dispError) throw dispError;

      const diaSemana = new Date(`${dataString}T12:00:00`).getDay();
      const fechadoPorPadrao = diaSemana === 0 || diaSemana === 1; // 0 = Domingo, 1 = Segunda

      const configDia = dispData
      ? { diaFechado: dispData.dia_fechado, horarios: dispData.horarios || [] }
      : { diaFechado: fechadoPorPadrao, horarios: fechadoPorPadrao ? [] : HORARIOS_PADRAO };

    if (configDia.diaFechado || configDia.horarios.length === 0) {
      gradeHorarios.innerHTML = '<p style="color: #fca5a5; font-size: 0.9em; grid-column: 1/-1; text-align: center;">Não há atendimento disponível nesta data.</p>';
      return;
    }

    // Busca agendamentos ativos daquele dia
    const { data: agendados, error: agError } = await sb
      .from("agendamentos")
      .select("data_hora_inicio, data_hora_fim, status")
      .gte("data_hora_inicio", `${dataString}T00:00:00`)
      .lte("data_hora_inicio", `${dataString}T23:59:59`)
      .neq("status", "CANCELADO");

    if (idRequisicao !== requisicaoGradeAtual) return;
    if (agError) throw agError;

    const slotsOcupadosSet = new Set();
    (agendados || []).forEach((a) => {
      let cursor = new Date(a.data_hora_inicio);
      const fim = new Date(a.data_hora_fim);
      while (cursor < fim) {
        const hh = String(cursor.getHours()).padStart(2, "0");
        const mm = String(cursor.getMinutes()).padStart(2, "0");
        slotsOcupadosSet.add(`${hh}:${mm}`);
        cursor = new Date(cursor.getTime() + 30 * 60000);
      }
    });

    const horariosAbertosSet = new Set(configDia.horarios);
    const blocosNecessarios = calcularBlocosNecessarios();
    const agora = new Date();
    const horariosJaAdicionados = new Set();
    gradeHorarios.innerHTML = "";

    configDia.horarios.forEach((hora) => {
      if (horariosJaAdicionados.has(hora)) return;
      horariosJaAdicionados.add(hora);

      const dataHoraSlot = new Date(`${dataString}T${hora}:00`);
      if (dataHoraSlot <= agora) return;

      let cabeNaGrade = true;
      for (let i = 0; i < blocosNecessarios; i++) {
        const slotVerificar = somarMinutosHorario(hora, i * 30);
        if (!horariosAbertosSet.has(slotVerificar) || slotsOcupadosSet.has(slotVerificar)) {
          cabeNaGrade = false;
          break;
        }
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-horario";
      btn.textContent = hora;

      if (!cabeNaGrade) {
        btn.disabled = true;
        btn.title = "Indisponível para a duração selecionada";
      } else {
        btn.addEventListener("click", () => {
          document.querySelectorAll(".btn-horario").forEach((b) => b.classList.remove("selecionado"));
          btn.classList.add("selecionado");
          horarioSelecionado.value = hora;
          btnConfirmar.disabled = false;
        });
      }
      gradeHorarios.appendChild(btn);
    });

    if (gradeHorarios.children.length === 0) {
      gradeHorarios.innerHTML = '<p style="color: #94a3b8; font-size: 0.9rem; grid-column: 1 / -1; text-align: center;">Não há mais horários disponíveis para hoje. Escolha outra data.</p>';
    }
  } catch (e) {
    if (idRequisicao !== requisicaoGradeAtual) return;
    gradeHorarios.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center;">
        <p style="color: #f87171; font-size: 0.9rem; margin-bottom: 10px;">
          Erro de conexão ao buscar horários. Verifique sua internet e tente novamente.
        </p>
        <button type="button" id="btnTentarHorarios"
          style="padding: 8px 16px; border-radius: 6px; border: 1px solid #eab308; background: transparent; color: #eab308; font-size: 0.85rem; cursor: pointer;">
          Tentar novamente
        </button>
      </div>
    `;
    document.getElementById("btnTentarHorarios").addEventListener("click", () => {
      dataAgendamento.dispatchEvent(new Event("change"));
    });
  }
}

const modalConfirmacao = document.getElementById("modalConfirmacao");
const resumoModal = document.getElementById("resumoModal");
const btnCancelarModal = document.getElementById("btnCancelarModal");
const btnConfirmarModal = document.getElementById("btnConfirmarModal");

let dadosPendentes = null;

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const nome = document.getElementById("nomeCliente").value.trim();
  const telefone = document.getElementById("telefoneCliente").value.trim();
  const selecionados = obterServicosSelecionados();
  const data = dataAgendamento.value;
  const hora = horarioSelecionado.value;

  if (nome.length < 4) {
    exibirMensagem("Por favor, digite seu nome completo (mínimo 4 letras).", "erro");
    return;
  }
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ\s]+$/.test(nome)) {
    exibirMensagem("O nome deve conter apenas letras.", "erro");
    return;
  }

  const whatsappValido =
    /^[1-9][0-9]9\d{8}$/.test(telefone) &&
    !/^(\d)\1{10}$/.test(telefone) &&
    !/^(\d)\1{7}$/.test(telefone.slice(3));

  if (/\s/.test(telefone)) {
  exibirMensagem("O número contém espaços. Digite apenas os números, sem espaços (ex: 44999998888).", "erro");
  return;
}

if (!whatsappValido) {
  exibirMensagem("Por favor, digite um WhatsApp válido com DDD, apenas números e sem espaços (ex: 44999998888).", "erro");
  return;
}
  if (selecionados.length === 0) {
    exibirMensagem("Por favor, selecione pelo menos um serviço.", "erro");
    return;
  }
  if (!data || !hora) {
    exibirMensagem("Por favor, escolha uma data e um horário disponível.", "erro");
    return;
  }
  if (data < hojeISO) {
    exibirMensagem("Por favor, escolha uma data a partir de hoje.", "erro");
    return;
  }

  const [anoD, mesD, diaD] = data.split("-");
  const dataFormatada = `${diaD}/${mesD}/${anoD}`;
  const nomesServicos = selecionados.map((s) => s.nome).join(" + ");
  const duracaoTotal = selecionados.reduce((acc, s) => acc + (s.duracaoMinutos || 30), 0);
  const valorTotal = selecionados.reduce((acc, s) => acc + Number(s.preco || 0), 0);
  const valorFormatado = `R$ ${valorTotal.toFixed(2).replace(".", ",")}`;

  dadosPendentes = { nome, telefone, nomesServicos, duracaoTotal, valorTotal, valorFormatado, data, dataFormatada, hora };

  resumoModal.innerHTML = `
    <div><strong style="color: #fcd34d;">Cliente:</strong> ${nome}</div>
    <div><strong style="color: #fcd34d;">WhatsApp:</strong> ${telefone}</div>
    <div><strong style="color: #fcd34d;">Serviços:</strong> ${nomesServicos}</div>
    <div><strong style="color: #fcd34d;">Duração estimada:</strong> ${duracaoTotal} min</div>
    <div><strong style="color: #fcd34d;">Valor Total:</strong> ${valorFormatado}</div>
    <div><strong style="color: #fcd34d;">Data e Hora:</strong> ${dataFormatada} às ${hora}</div>
  `;
  modalConfirmacao.style.display = "flex";
});

btnCancelarModal.addEventListener("click", () => {
  modalConfirmacao.style.display = "none";
  dadosPendentes = null;
});

btnConfirmarModal.addEventListener("click", async () => {
  if (!dadosPendentes) return;

  const { nome, telefone, nomesServicos, duracaoTotal, valorTotal, data, dataFormatada, hora } = dadosPendentes;
  btnConfirmarModal.disabled = true;
  btnConfirmarModal.textContent = "Agendando...";

  try {
    // Trava: máximo de 2 agendamentos ativos (CONFIRMADO) por telefone
    const { count, error: erroContagem } = await sb
      .from("agendamentos")
      .select("*", { count: "exact", head: true })
      .eq("telefone_cliente", telefone)
      .eq("status", "CONFIRMADO");

    if (erroContagem) throw erroContagem;

    if (count >= 2) {
      modalConfirmacao.style.display = "none";
      exibirMensagem(
        "Você já possui 2 agendamentos ativos. Cancele ou aguarde concluir um deles para marcar outro.",
        "erro"
      );
      return;
    }

    const blocos = Math.max(1, Math.ceil(duracaoTotal / 30));
    const horaFim = somarMinutosHorario(hora, blocos * 30);

    const { data: agendamentoCriado, error } = await sb
      .from("agendamentos")
      .insert([{
        nome_cliente: nome,
        telefone_cliente: telefone,
        nome_servico: nomesServicos,
        preco_servico: valorTotal,
        data_hora_inicio: `${data}T${hora}:00`,
        data_hora_fim: `${data}T${horaFim}:00`,
        status: "CONFIRMADO"
      }])
      .select()
      .single();

    if (error) throw error;

    modalConfirmacao.style.display = "none";
    if (typeof gtag === "function") gtag("event", "agendamento_concluido");

    exibirMensagem(`Agendamento de <strong>${nome}</strong> confirmado! Abrindo WhatsApp...`, "sucesso");

    const linkGerenciamento = `${window.location.origin}/meu-agendamento.html?id=${agendamentoCriado.id}`;
    const mensagemWhatsApp =
      `Olá! Acabei de fazer um agendamento pelo site:\n\n` +
      `• *Cliente:* ${agendamentoCriado.nome_cliente}\n` +
      `• *Serviço(s):* ${agendamentoCriado.nome_servico}\n` +
      `• *Data/Horário:* ${dataFormatada} às ${hora}\n` +
      `• *Valor Total:* R$ ${Number(agendamentoCriado.preco_servico).toFixed(2).replace(".", ",")}\n\n` +
      `• *Link para salvar no Google Agenda, consultar ou cancelar:*\n\n${linkGerenciamento}\n\n` +
      `Poderia confirmar, por favor?`;

    form.reset();
    servicosSelecionadosIds = [];
    renderizarListaServicos();
    atualizarResumoServicos();
    gradeHorarios.innerHTML = '<p style="color: #94a3b8; font-size: 0.9em; grid-column: 1 / -1;">Selecione uma data acima para ver os horários.</p>';
    btnConfirmar.disabled = true;

    window.open(`https://wa.me/${WHATSAPP_PROFISSIONAL}?text=${encodeURIComponent(mensagemWhatsApp)}`, "_blank");
  } catch (err) {
    modalConfirmacao.style.display = "none";
    exibirMensagem(err.message || "Erro ao realizar agendamento.", "erro");
  } finally {
    btnConfirmarModal.disabled = false;
    btnConfirmarModal.textContent = "Confirmar";
    dadosPendentes = null;
  }
});

function atualizarDataNoChange() {
  const valor = dataAgendamento.value;
  if (!valor) {
    esconderMensagem();
    renderizarGradeHorarios("");
    return;
  }
  if (Number(valor.split("-")[0]) < 2000) return;

  if (valor < hojeISO) {
    exibirMensagem("Não é possível selecionar uma data que já passou.", "erro");
    gradeHorarios.innerHTML = '<p style="color: #94a3b8; font-size: 0.9em; grid-column: 1 / -1; text-align: center;">Selecione uma data válida para ver os horários.</p>';
    horarioSelecionado.value = "";
    btnConfirmar.disabled = true;
    return;
  }

  esconderMensagem();
  renderizarGradeHorarios(valor);
}

dataAgendamento.addEventListener("change", atualizarDataNoChange);
dataAgendamento.addEventListener("blur", () => {
  if (dataAgendamento.value && dataAgendamento.value < hojeISO) {
    exibirMensagem("Não é possível selecionar uma data que já passou.", "erro");
    dataAgendamento.value = hojeISO;
    renderizarGradeHorarios(hojeISO);
  }
});

btnConfirmar.disabled = true;
carregarServicos();
