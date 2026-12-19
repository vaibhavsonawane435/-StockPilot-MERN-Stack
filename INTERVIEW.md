# Interview preparation

1. **Why use a MongoDB transaction for stock movements?** The quantity and history record must commit together. A failed write rolls back both.
2. **How do concurrent removals avoid overselling?** Transactions detect conflicting writes. The driver retries transient conflicts, and the service rechecks the current quantity.
3. **Why prevent quantity edits through the product endpoint?** All changes need a reason and a permanent movement record.
4. **How are deleted products represented in history?** Each movement stores a name and SKU snapshot.
5. **How do you protect routes?** The client checks session state for navigation, while the API verifies the JWT and loads the current user and role.
6. **Why does registration not assign admin roles?** Public registration creates inventory managers. An operator can promote an existing user through the server CLI.
7. **How is duplicate data prevented?** Unique MongoDB indexes enforce email, SKU, and case-insensitive category name uniqueness.
8. **How are category deletions protected?** Category locking and product reference checks run inside a transaction.
9. **How are dashboard metrics calculated?** MongoDB aggregations calculate units, cost valuation, threshold counts, category totals, and movement trends.
10. **What would change for multiple businesses?** Add a tenant identifier to users and inventory records, scope every query and unique index, and test isolation.
11. **Why does local MongoDB need a replica set?** Multi-document transactions require a supported replica-set or sharded deployment.
12. **What would you improve before a larger rollout?** Add token revocation, tenant isolation, configurable currency, observability, backup procedures, and broader browser tests.
