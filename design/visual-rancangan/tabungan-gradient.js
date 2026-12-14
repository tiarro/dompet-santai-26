const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const find = selector => document.querySelector(selector)
const elements = {
  scenario: find('#scenario'), theme: find('#theme-toggle'), newTarget: find('#new-target'),
  heroKicker: find('#hero-kicker'), heroTitle: find('#hero-title'), heroDescription: find('#hero-description'),
  heroProgress: find('#hero-progress'), heroMeter: find('#hero-meter'), heroAmount: find('#hero-amount'),
  heroTarget: find('#hero-target'), heroPercent: find('#hero-percent'), heroHint: find('#hero-hint'), heroAction: find('#hero-action'),
  statTotal: find('#stat-total'), statActive: find('#stat-active'), statAchieved: find('#stat-achieved'),
  grid: find('#goal-grid'), goalTemplate: find('#goal-template'), empty: find('#goal-empty'),
  emptyTitle: find('#empty-title'), emptyDescription: find('#empty-description'), goalPresets: find('#goal-presets'),
  activity: find('#activity-list'), activityEmpty: find('#activity-empty'), feedback: find('#feedback'),
  dialog: find('#action-dialog'), dialogTitle: find('#dialog-title'), form: find('#action-form'),
  createFields: find('#create-fields'), depositFields: find('#deposit-fields'), depositGoal: find('#deposit-goal'),
  goalName: find('#goal-name'), wallet: find('#wallet'), depositPresets: find('#deposit-presets'),
  amount: find('#amount'), amountLabel: find('#amount-label'), impact: find('#amount-impact'),
  error: find('#form-error'), submit: find('#submit-action'),
}
const filters = [...document.querySelectorAll('[data-filter]')]
const symbols = new Map([['Dana Darurat', '◈'], ['Liburan', '✈'], ['Pendidikan', '◇'], ['Laptop Baru', '□']])
const demoGoals = [
  { id: 1, name: 'Dana Darurat', total: 3_000_000, balance: 1_800_000, months: 3 },
  { id: 2, name: 'Liburan', total: 1_500_000, balance: 650_000 },
  { id: 3, name: 'Laptop Baru', total: 2_000_000, balance: 2_000_000 },
]
const percent = goal => Math.min(100, Math.floor(goal.balance / goal.total * 100))
const remaining = goal => Math.max(0, goal.total - goal.balance)
const complete = goal => remaining(goal) === 0
let state
let action
let feedbackTimer

function reset(scenario) {
  const goals = scenario === 'empty' ? [] : (scenario === 'achieved' ? demoGoals.slice(-1) : demoGoals).map(goal => ({ ...goal }))
  state = {
    goals, nextId: 4,
    selected: goals[0]?.id,
    filter: scenario === 'achieved' ? 'achieved' : 'active',
    wallets: [{ name: 'Bank', balance: 1_500_000 }, { name: 'E-Wallet', balance: 250_000 }],
    activity: goals.slice(0, 2).map(goal => ({ name: goal.name, amount: goal.balance, source: 'Bank', time: 'Setoran contoh' })),
  }
  elements.feedback.hidden = true
  render()
}

function currentGoal() {
  return state.goals.find(goal => goal.id === state.selected)
}

function renderHero() {
  const goal = currentGoal()
  const achieved = goal ? complete(goal) : false
  elements.heroProgress.hidden = !goal
  elements.heroKicker.textContent = !goal ? 'Target pertama' : achieved ? 'Target tercapai' : 'Target pilihan'
  elements.heroTitle.textContent = goal?.name ?? 'Apa yang ingin kamu wujudkan?'
  elements.heroDescription.textContent = !goal
    ? 'Mulai dengan satu tujuan dan nominal yang nyaman buatmu.'
    : achieved ? 'Dana untuk tujuan ini sudah terkumpul.' : 'Sisa ' + rupiah.format(remaining(goal)) + ' menuju targetmu.'
  elements.heroAction.textContent = goal && !achieved ? 'Tambah Tabungan' : 'Buat Target'
  elements.heroHint.hidden = !goal || achieved
  if (!goal) return
  const progress = percent(goal)
  elements.heroAmount.textContent = rupiah.format(goal.balance)
  elements.heroTarget.textContent = 'dari ' + rupiah.format(goal.total)
  elements.heroPercent.textContent = progress + '%'
  elements.heroMeter.value = progress
  elements.heroMeter.setAttribute('aria-label', 'Progres ' + goal.name)
  const monthly = goal.months ? rupiah.format(Math.ceil(remaining(goal) / goal.months)) : ''
  elements.heroHint.textContent = goal.months
    ? 'Perkiraan ' + monthly + ' per bulan selama ' + goal.months + ' bulan.'
    : 'Pilih nominal setoran sesuai kemampuanmu.'
}

function renderSummary() {
  elements.statTotal.textContent = rupiah.format(state.goals.reduce((total, goal) => total + goal.balance, 0))
  elements.statActive.textContent = state.goals.filter(goal => !complete(goal)).length
  elements.statAchieved.textContent = state.goals.filter(complete).length
}

function focusHero() {
  elements.heroTitle.focus()
}

function renderGoals() {
  const showingActive = state.filter === 'active'
  const visible = state.goals.filter(goal => showingActive ? !complete(goal) : complete(goal))
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === state.filter)))
  elements.empty.hidden = visible.length > 0
  elements.emptyTitle.textContent = showingActive ? 'Mulai dari satu tujuan' : 'Belum ada target tercapai'
  elements.emptyDescription.textContent = showingActive
    ? 'Pilih contoh untuk mengisi nama target, lalu tentukan nominalmu.'
    : 'Target akan muncul di sini saat dana yang terkumpul mencapai nominal tujuan.'
  elements.goalPresets.hidden = !showingActive
  elements.grid.replaceChildren(...visible.map(goal => {
    const card = elements.goalTemplate.content.firstElementChild.cloneNode(true)
    const achieved = complete(goal)
    card.dataset.complete = achieved
    card.querySelector('.goal-icon').textContent = symbols.get(goal.name) ?? '⚑'
    card.querySelector('.goal-mark').textContent = achieved ? 'Tercapai' : percent(goal) + '% terkumpul'
    card.querySelector('h3').textContent = goal.name
    card.querySelector('.goal-amount').textContent = rupiah.format(goal.balance) + ' dari ' + rupiah.format(goal.total)
    card.querySelector('progress').value = percent(goal)
    card.querySelector('progress').setAttribute('aria-label', 'Progres ' + goal.name)
    card.querySelector('.goal-remaining').textContent = achieved ? 'Dana target sudah terkumpul' : 'Sisa ' + rupiah.format(remaining(goal))
    const button = card.querySelector('.goal-action')
    button.textContent = 'Lihat progres'
    button.setAttribute('aria-label', 'Lihat progres ' + goal.name)
    button.addEventListener('click', () => {
      state.selected = goal.id
      renderHero()
      focusHero()
    })
    return card
  }))
}

function renderActivity() {
  elements.activity.hidden = !state.activity.length
  elements.activityEmpty.hidden = state.activity.length > 0
  elements.activity.replaceChildren(...state.activity.map(item => {
    const row = document.createElement('li')
    const details = document.createElement('div')
    const title = document.createElement('strong')
    const source = document.createElement('small')
    const amount = document.createElement('strong')
    title.textContent = item.name
    source.textContent = item.time + ' · Dari ' + item.source
    amount.className = 'positive'
    amount.textContent = '+' + rupiah.format(item.amount)
    details.append(title, source)
    row.append(details, amount)
    return row
  }))
}

function render() {
  renderHero()
  renderSummary()
  renderGoals()
  renderActivity()
}

function readAmount() {
  const value = elements.amount.value.trim()
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(value)) return null
  const amount = Number(value.replaceAll('.', ''))
  return amount > 0 && amount <= 999_999_999_999 ? amount : null
}

function updateImpact() {
  if (action?.kind !== 'deposit') return
  const goal = action.goal
  const amount = readAmount()
  const wallet = state.wallets[Number(elements.wallet.value)]
  elements.impact.hidden = !amount || !wallet || amount > Math.min(wallet.balance, remaining(goal))
  if (!elements.impact.hidden) {
    const next = percent({ ...goal, balance: goal.balance + amount })
    elements.impact.textContent = next === 100 ? 'Setoran ini akan membuat targetmu tercapai.' :
      'Progres setelah setoran ' + next + '% · Sisa ' + rupiah.format(remaining(goal) - amount) + '.'
  }
  elements.depositPresets.querySelectorAll('button').forEach(button =>
    button.setAttribute('aria-pressed', String(Number(button.value) === amount)))
}

function openAction(kind, goal, name = '') {
  const depositing = kind === 'deposit'
  action = { kind, goal }
  elements.form.reset()
  elements.error.hidden = elements.impact.hidden = true
  elements.createFields.hidden = depositing
  elements.depositFields.hidden = !depositing
  elements.goalName.required = !depositing
  elements.goalName.value = name
  elements.dialogTitle.textContent = depositing ? 'Tambah Tabungan' : 'Buat Target'
  elements.amountLabel.textContent = depositing ? 'Nominal setoran (Rp)' : 'Nominal target (Rp)'
  elements.submit.textContent = depositing ? 'Simulasikan setoran' : 'Simpan target contoh'
  if (depositing) {
    elements.depositGoal.textContent = goal.name
    elements.wallet.replaceChildren(...state.wallets.map((wallet, index) =>
      new Option(wallet.name + ' · ' + rupiah.format(wallet.balance), index)))
    elements.depositPresets.replaceChildren(...[25_000, 50_000, 100_000].filter(amount => amount <= remaining(goal)).map(amount => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'outline'
      button.value = amount
      button.textContent = rupiah.format(amount)
      button.setAttribute('aria-pressed', 'false')
      button.addEventListener('click', () => {
        elements.amount.value = amount
        elements.error.hidden = true
        updateImpact()
      })
      return button
    }))
  }
  elements.dialog.showModal()
  const firstField = depositing ? elements.amount : elements.goalName
  firstField.focus()
}

function showFeedback(message) {
  clearTimeout(feedbackTimer)
  elements.feedback.hidden = false
  elements.feedback.textContent = message
  feedbackTimer = setTimeout(() => { elements.feedback.hidden = true }, 6500)
}

function showError(message) {
  elements.error.textContent = message
  elements.error.hidden = false
}

elements.form.addEventListener('submit', event => {
  event.preventDefault()
  const amount = readAmount()
  if (!amount) {
    showError('Masukkan nominal rupiah bulat yang lebih besar dari nol.')
    return
  }
  let message
  if (action.kind === 'create') {
    const name = elements.goalName.value.trim()
    if (!name) {
      showError('Masukkan nama target.')
      return
    }
    const goal = { id: state.nextId++, name, total: amount, balance: 0 }
    state.goals.push(goal)
    state.selected = goal.id
    state.filter = 'active'
    message = 'Target contoh dibuat. Kamu bisa mencoba setoran pertama.'
  } else {
    const wallet = state.wallets[Number(elements.wallet.value)]
    const goal = action.goal
    if (amount > wallet.balance) {
      showError('Saldo contoh di ' + wallet.name + ' belum cukup untuk nominal ini.')
      return
    }
    if (amount > remaining(goal)) {
      showError('Nominal melebihi sisa target contoh sebesar ' + rupiah.format(remaining(goal)) + '.')
      return
    }
    wallet.balance -= amount
    goal.balance += amount
    state.activity.unshift({ name: goal.name, amount, source: wallet.name, time: 'Baru saja' })
    if (complete(goal)) state.filter = 'achieved'
    message = complete(goal) ? 'Target ' + goal.name + ' tercapai dalam simulasi.' : 'Setoran contoh sebesar ' + rupiah.format(amount) + ' dicatat.'
  }
  elements.dialog.close()
  render()
  focusHero()
  showFeedback(message)
})

elements.amount.addEventListener('input', () => {
  elements.error.hidden = true
  updateImpact()
})
elements.wallet.addEventListener('change', () => {
  elements.error.hidden = true
  updateImpact()
})
elements.newTarget.addEventListener('click', () => openAction('create'))
elements.heroAction.addEventListener('click', () => {
  const goal = currentGoal()
  if (goal && !complete(goal)) openAction('deposit', goal)
  else openAction('create')
})
find('#close-dialog').addEventListener('click', () => elements.dialog.close())
find('#cancel-dialog').addEventListener('click', () => elements.dialog.close())
elements.scenario.addEventListener('change', () => reset(elements.scenario.value))
elements.theme.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  elements.theme.setAttribute('aria-pressed', dark)
})
filters.forEach(button => button.addEventListener('click', () => {
  state.filter = button.dataset.filter
  renderGoals()
}))
document.querySelectorAll('[data-preset]').forEach(button => button.addEventListener('click', () =>
  openAction('create', null, button.dataset.preset)))
reset(elements.scenario.value)
