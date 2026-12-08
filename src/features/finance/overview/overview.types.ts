type Money = string;

export interface MoneyOverview {
  month: string;
  mainCurrency: string;
  budget: { currency: string; amount: Money; spent: Money; left: Money };
  currencies: {
    currency: string;
    income: {
      expected: Money;
      received: Money;
      allowancesExpected: Money;
      allowancesReceived: Money;
    };
    household: {
      spent: Money;
      fromSharedAccounts: Money;
      helpByMember: {
        userId: string;
        displayName: string | null;
        amount: Money;
      }[];
    };
    mine: { personalSpent: Money; helpedHousehold: Money };
  }[];
}
