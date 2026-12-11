export const APP_STRINGS = {
  appName: "Operix",
  /**
   * Brand wordmark caption (UI-D05-VP1). The approved shell shows the product
   * name with a small uppercase function line beneath it; this is the same
   * product, not new branding, and it is decorative inside a link whose
   * accessible name is already the product name.
   */
  appTagline: "Operations",
  appDescription: "Super Admin Financial & Operations Dashboard",
  dashboardTitles: {
    superAdmin: "Operix - Super Admin Dashboard",
    admin: "Operix - Admin Dashboard",
    member: "Operix - Member Dashboard",
    default: "Operix - Dashboard",
  },
  welcomePrefix: "Welcome Back,",
  actions: {
    addNewWallet: "Add New Wallet",
    exportReport: "Export Report",
    last6Months: "Last 6 Months",
    send: "Send",
    receive: "Receive",
    viewAll: "View All",
    monthly: "Monthly",
    annually: "Annually",
    searchPlaceholder: "Search anything...",
    notifications: "Notifications",
    openSettings: "Open Settings",
    expand: "Expand Details",
    myProfile: "My Profile",
    logout: "Log out",
    download: "Download",
    moreOptions: "More Options",
  },
  /**
   * Header command palette (UI-D05-VP3-A).
   *
   * The wording is deliberately about **pages and actions**, never about tasks,
   * members or reports: Operix has no cross-entity search contract, so the palette
   * only lists destinations the viewer may already open plus the one shell action
   * it can trigger. `searchScope` is the single place that states that limit.
   */
  search: {
    triggerLabel: "Search pages and actions",
    placeholder: "Search pages and actions...",
    dialogTitle: "Search pages and actions",
    scope: "Finds pages and actions you can open, not tasks, members or reports.",
    noResultsTitle: (query: string) => `No pages match "${query}"`,
    noResultsHint: "Try a destination name such as Dashboard, Tasks or Reports.",
    resultCount: (count: number) => (count === 1 ? "1 result" : `${count} results`),
    shortcut: "Ctrl K",
    closeLabel: "Close search",
    keyboardHints: "Up and Down to move, Enter to open, Esc to close",
    askOperix: "Ask Operix",
    askOperixDescription: "Open the Operix assistant",
  },
  headers: {
    dashboard: "Dashboard",
    reports: "Reports",
    paymentGoal: "Payment Goal",
    paymentGoalSubtitle: "Total amount goal",
    engagementRate: "Engagement Rate",
    totalBalance: "Total Balance",
    weeklyRevenue: "Weekly Revenue",
    amountOfCredit: "Amount of credit",
    paymentHistory: "Payment History",
    paymentHistorySubtitle: "Recent payment history",
    mandatoryPayments: "Mandatory Payments",
    mandatoryPaymentsSubtitle: "Upcoming payments",
    revenueVsExpenses: "Revenue vs Expenses",
    recentReports: "Recent Reports",
  },
  tableColumns: {
    name: "NAME",
    date: "DATE",
    time: "TIME",
    status: "STATUS",
    amount: "AMOUNT",
    reportName: "REPORT NAME",
    type: "TYPE",
    generatedDate: "GENERATED DATE",
    actions: "ACTIONS",
  },
  cardDetails: {
    creditCard: "Credit Card",
    visa: "VISA",
    mastercard: "MASTERCARD",
    expPrefix: "Exp",
  },
  chartLegends: {
    revenue: "Revenue",
    expenses: "Expenses",
  },
  navigation: {
    people: "People",
    operations: "Operations",
    overview: "Overview",
    management: "People & Teams",
    tools: "Operations & Tools",
  },
  ariaLabels: {
    userProfile: "User Profile Menu",
    notifications: "View notifications",
    search: "Search dashboard",
    dateRangeSelector: "Select date range filter",
    addNewWallet: "Add new wallet",
    exportReport: "Export report file",
    cardOptions: "Credit card options",
    engagementFilter: "Filter engagement rate by time period",
    sendMoney: "Send money",
    receiveMoney: "Receive money",
    viewPaymentHistoryOptions: "Payment history filter options",
    viewMandatoryPayments: "View upcoming mandatory payments",
    addMandatoryPayee: "Add new mandatory payee",
    mainNavigation: "Main navigation sidebar",
    topNavigation: "Top navigation tabs",
    peopleDropdown: "People management menu",
    operationsDropdown: "Operations menu",
    downloadReport: "Download report document",
    reportOptions: "Report item options",
  },
} as const;
