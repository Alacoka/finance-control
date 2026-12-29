import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Plus, Trash2, Wallet } from 'lucide-react'

interface ContaFixa {
  id: string
  nome: string
  valor: number
  vencimento: number // dia do mês (1-31)
}

interface GastoRapido {
  id: string
  descricao: string
  valor: number
  data: string // ISO
}

interface Estado {
  salario: number
  contas: ContaFixa[]
  pagasPorMes: Record<string, string[]>
  gastos: GastoRapido[]
}

const ESTADO_INICIAL: Estado = {
  salario: 2500,
  contas: [
    { id: 'energia', nome: 'Energia', valor: 300, vencimento: 10 },
    { id: 'internet', nome: 'Internet', valor: 144.99, vencimento: 12 },
    { id: 'plano-movel', nome: 'Plano móvel', valor: 40, vencimento: 12 },
    { id: 'apartamento', nome: 'Apartamento', valor: 800, vencimento: 30 },
  ],
  pagasPorMes: {},
  gastos: [],
}

const CHAVE = 'controle-de-gastos-v1'

function carregar(): Estado {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (bruto) return { ...ESTADO_INICIAL, ...JSON.parse(bruto) }
  } catch {
    // ignora e usa o estado inicial
  }
  return ESTADO_INICIAL
}

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const chaveMes = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

const nomeMes = (d: Date) =>
  d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

export default function App() {
  const [estado, setEstado] = useState<Estado>(carregar)
  const [mes, setMes] = useState(() => {
    const hoje = new Date()
    return new Date(hoje.getFullYear(), hoje.getMonth(), 1)
  })
  const [novaConta, setNovaConta] = useState({ nome: '', valor: '', vencimento: '' })
  const [novoGasto, setNovoGasto] = useState({ descricao: '', valor: '' })

  useEffect(() => {
    localStorage.setItem(CHAVE, JSON.stringify(estado))
  }, [estado])

  const mesChave = chaveMes(mes)
  const pagas = estado.pagasPorMes[mesChave] ?? []

  const totalContas = useMemo(
    () => estado.contas.reduce((soma, c) => soma + c.valor, 0),
    [estado.contas],
  )
  const gastosDoMes = estado.gastos.filter((g) => g.data.startsWith(mesChave))
  const totalGastos = gastosDoMes.reduce((soma, g) => soma + g.valor, 0)
  const sobra = estado.salario - totalContas - totalGastos
  const comprometido =
    estado.salario > 0 ? Math.round(((totalContas + totalGastos) / estado.salario) * 100) : 0
  const diasNoMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()

  const contasOrdenadas = [...estado.contas].sort((a, b) => a.vencimento - b.vencimento)
  const proximaConta = contasOrdenadas.find((c) => !pagas.includes(c.id))

  function alternarPaga(id: string) {
    setEstado((e) => {
      const atuais = e.pagasPorMes[mesChave] ?? []
      const novas = atuais.includes(id)
        ? atuais.filter((x) => x !== id)
        : [...atuais, id]
      return { ...e, pagasPorMes: { ...e.pagasPorMes, [mesChave]: novas } }
    })
  }

  function adicionarConta() {
    const valor = parseFloat(novaConta.valor.replace(',', '.'))
    const vencimento = parseInt(novaConta.vencimento, 10)
    if (!novaConta.nome.trim() || !(valor > 0) || !(vencimento >= 1 && vencimento <= 31)) return
    setEstado((e) => ({
      ...e,
      contas: [
        ...e.contas,
        { id: crypto.randomUUID(), nome: novaConta.nome.trim(), valor, vencimento },
      ],
    }))
    setNovaConta({ nome: '', valor: '', vencimento: '' })
  }

  function removerConta(id: string) {
    setEstado((e) => ({ ...e, contas: e.contas.filter((c) => c.id !== id) }))
  }

  function adicionarGasto() {
    const valor = parseFloat(novoGasto.valor.replace(',', '.'))
    if (!novoGasto.descricao.trim() || !(valor > 0)) return
    setEstado((e) => ({
      ...e,
      gastos: [
        {
          id: crypto.randomUUID(),
          descricao: novoGasto.descricao.trim(),
          valor,
          data: new Date().toISOString().slice(0, 10),
        },
        ...e.gastos,
      ],
    }))
    setNovoGasto({ descricao: '', valor: '' })
  }

  return (
    <div className="min-h-screen bg-violet-50 text-gray-900">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <header className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-violet-900">
            <Wallet className="text-violet-600" /> Controle de Gastos
          </h1>
          <div className="flex items-center gap-1">
            <button
              aria-label="Mês anterior"
              className="rounded-full p-2 text-violet-700 hover:bg-violet-100"
              onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}
            >
              <ChevronLeft />
            </button>
            <span className="min-w-36 text-center font-medium capitalize">{nomeMes(mes)}</span>
            <button
              aria-label="Próximo mês"
              className="rounded-full p-2 text-violet-700 hover:bg-violet-100"
              onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}
            >
              <ChevronRight />
            </button>
          </div>
        </header>

        <section className="mt-6 rounded-3xl bg-violet-900 p-6 text-white shadow-lg">
          <p className="text-sm text-violet-300">Sobra do mês</p>
          <p className="mt-1 text-4xl font-bold">{brl(sobra)}</p>
          <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-violet-300">Salário</p>
              <p className="font-semibold">{brl(estado.salario)}</p>
            </div>
            <div>
              <p className="text-violet-300">Comprometido</p>
              <p className="font-semibold">{comprometido}%</p>
            </div>
            <div>
              <p className="text-violet-300">Sobra por dia</p>
              <p className="font-semibold">{brl(sobra / diasNoMes)}</p>
            </div>
          </div>
          {proximaConta && (
            <p className="mt-4 rounded-xl bg-violet-800 px-4 py-2 text-sm">
              Próxima conta: <strong>{proximaConta.nome}</strong> — {brl(proximaConta.valor)}{' '}
              (vence dia {proximaConta.vencimento})
            </p>
          )}
        </section>

        <section className="mt-6 rounded-3xl bg-white p-6 shadow">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Contas fixas</h2>
            <span className="text-sm text-gray-500">Total: {brl(totalContas)}</span>
          </div>
          <ul className="mt-4 divide-y">
            {contasOrdenadas.map((conta) => {
              const paga = pagas.includes(conta.id)
              return (
                <li key={conta.id} className="flex items-center gap-3 py-3">
                  <button
                    aria-label={paga ? `Desmarcar ${conta.nome}` : `Marcar ${conta.nome} como paga`}
                    onClick={() => alternarPaga(conta.id)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                      paga
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-violet-300 text-transparent hover:border-violet-500'
                    }`}
                  >
                    <Check size={16} />
                  </button>
                  <div className="flex-1">
                    <p className={paga ? 'text-gray-400 line-through' : 'font-medium'}>
                      {conta.nome}
                    </p>
                    <p className="text-sm text-gray-500">Vence dia {conta.vencimento}</p>
                  </div>
                  <span className="font-semibold">{brl(conta.valor)}</span>
                  <button
                    aria-label={`Remover ${conta.nome}`}
                    onClick={() => removerConta(conta.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="mt-4 grid grid-cols-[1fr_110px_90px_auto] gap-2">
            <input
              placeholder="Nova conta"
              value={novaConta.nome}
              onChange={(e) => setNovaConta({ ...novaConta, nome: e.target.value })}
              className="rounded-xl border px-3 py-2 outline-none focus:border-violet-500"
            />
            <input
              placeholder="Valor"
              inputMode="decimal"
              value={novaConta.valor}
              onChange={(e) => setNovaConta({ ...novaConta, valor: e.target.value })}
              className="rounded-xl border px-3 py-2 outline-none focus:border-violet-500"
            />
            <input
              placeholder="Dia"
              inputMode="numeric"
              value={novaConta.vencimento}
              onChange={(e) => setNovaConta({ ...novaConta, vencimento: e.target.value })}
              className="rounded-xl border px-3 py-2 outline-none focus:border-violet-500"
            />
            <button
              onClick={adicionarConta}
              className="flex items-center gap-1 rounded-xl bg-violet-600 px-3 py-2 font-medium text-white hover:bg-violet-700"
            >
              <Plus size={18} /> Adicionar
            </button>
          </div>
        </section>

        <section className="mt-6 rounded-3xl bg-white p-6 shadow">
          <h2 className="text-lg font-semibold">Gasto rápido</h2>
          <div className="mt-4 grid grid-cols-[1fr_110px_auto] gap-2">
            <input
              placeholder="Descrição (ex.: mercado)"
              value={novoGasto.descricao}
              onChange={(e) => setNovoGasto({ ...novoGasto, descricao: e.target.value })}
              className="rounded-xl border px-3 py-2 outline-none focus:border-violet-500"
            />
            <input
              placeholder="Valor"
              inputMode="decimal"
              value={novoGasto.valor}
              onChange={(e) => setNovoGasto({ ...novoGasto, valor: e.target.value })}
              className="rounded-xl border px-3 py-2 outline-none focus:border-violet-500"
            />
            <button
              onClick={adicionarGasto}
              className="flex items-center gap-1 rounded-xl bg-violet-600 px-3 py-2 font-medium text-white hover:bg-violet-700"
            >
              <Plus size={18} /> Lançar
            </button>
          </div>
          {gastosDoMes.length > 0 && (
            <ul className="mt-4 divide-y text-sm">
              {gastosDoMes.map((g) => (
                <li key={g.id} className="flex justify-between py-2">
                  <span>{g.descricao}</span>
                  <span className="font-medium">{brl(g.valor)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-6 rounded-3xl bg-white p-6 shadow">
          <label className="text-lg font-semibold" htmlFor="salario">
            Salário mensal
          </label>
          <input
            id="salario"
            inputMode="decimal"
            value={estado.salario}
            onChange={(e) =>
              setEstado((s) => ({ ...s, salario: parseFloat(e.target.value) || 0 }))
            }
            className="mt-3 w-full rounded-xl border px-3 py-2 outline-none focus:border-violet-500"
          />
          <p className="mt-2 text-sm text-gray-500">
            Os dados ficam salvos só no seu navegador (localStorage).
          </p>
        </section>
      </div>
    </div>
  )
}
