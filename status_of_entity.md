```
Status của các entity ở backend:

Kitchen:
- FoodOrder: WAITING, COMPLETED;
- FoodOrderDetail: WAITING, SOLD_OUT, COOKED, CANCELLED;

Menu:
- Category: ACTIVE, INACTIVE
- Combo: ACTIVE, INACTIVE
- Food: ACTIVE, INACTIVE

Restaurant:
- Restaurant: ACTIVE, INACTIVE
- Floor: ACTIVE, INACTIVE
- Table: EMPTY, RESERVED, OCCUPIED, DIRTY, BLOCKED;

Customer:
- Customer: ACTIVE, INACTIVE

Payment:
- Invoice: UNPAID, PAID, CANCELLED
- Transaction: PENDING, SUCCESS, FAILED;

Reservation:
- Reservation/reserve: CONFIRMED, CHECKED_IN, CANCELLED 

Order:
- order: WAIT_CONFIRM, WAITING, PENDING, COMPLETED, CANCELED;
- orderdetail: WAIT_CONFIRM, COOKING, COOKED, CANCELED, SOLD_OUT;

```