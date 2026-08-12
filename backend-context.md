```

@Entity
@Table(name = "restaurants")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class RestaurantEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String name;

    @Column
    private String address;

    @Column
    private String phone;

    @Column
    private String status;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;
}

@Entity
@Table(name = "floors")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class FloorEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Column
    private int index;

    @Column
    private String status;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;
}


@Entity
@Table(name = "tables")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Column(name = "floor_id")
    private Long floorId;

    @Column(name = "table_number", nullable = false, unique = true)    
    private String tableNumber;

    @Column(name = "qr_code")
    private String qrCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TableStatus status;

    @CreationTimestamp
    @Column(name = "created_at")
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;

    @Column
    private int maxPerson;
}

@Entity
@Table(name = "categories")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class CategoryEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String name;

    @Column
    private String status;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}


@Entity
@Table(name = "combos")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class ComboEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String name;

    @Column
    private String status;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}

@Entity
@Table(name = "combo_details")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ComboDetailEntity {
    @EmbeddedId
    private ComboDetailId id;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;
}

@Embeddable
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ComboDetailId implements Serializable  {
    @Column(name = "food_id")
    private Long foodId;

    @Column(name = "combo_id")
    private Long comboId;
}

@Entity
@Table(name = "foods")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class FoodEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private BigDecimal price;

    @Column
    private String name;

    @Column
    private String url;

    @Column(name = "category_id")
    private Long categoryId;

    @Column
    private String status;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}

@Entity
@Table(name = "orders")
@Builder @NoArgsConstructor @AllArgsConstructor @Data
public class OrderEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String customerPhone;

    @Column
    private String customerName;

    @Column(name = "table_id")
    private Long tableId;

    @Column(name = "floor_id")
    private Long floorId;

    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Column(name = "total_price")
    private BigDecimal totalPrice;

    @Enumerated(EnumType.STRING)
    private OrderStatus status;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}


public enum OrderStatus {
    WAITING, PENDING, COMPLETED, CANCELED;
    
    public Set<OrderStatus> nextValidStatuses() {
        return switch (this) {
            case WAITING -> Set.of(COMPLETED, CANCELED, PENDING);
            case PENDING -> Set.of(COMPLETED);
            case COMPLETED, CANCELED -> Set.of();
        };
    }

    public Boolean canTransitionTo(OrderStatus status){
        return this.nextValidStatuses().contains(status);
    }
}

@Entity
@Table(name = "order_details")
@Builder @NoArgsConstructor @AllArgsConstructor @Data
public class OrderDetailEntity {
    @EmbeddedId
    private OrderDetailId id;

    @Column
    private int quantity;

    @Column
    private String foodName;

    @Column(name = "current_price")
    private BigDecimal currentPrice; 

    @Enumerated(EnumType.STRING)
    private OrderDetailStatus status;
}


@Embeddable
@Data @NoArgsConstructor @AllArgsConstructor
public class OrderDetailId implements Serializable {

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "food_id")
    private Long foodId;
}

public enum OrderDetailStatus {
    COOKING, COOKED, CANCELED, SOLD_OUT;
    
    public Set<OrderDetailStatus> nextValidStatuses() {
        return switch (this) {
            case COOKING -> Set.of(COOKED, SOLD_OUT, CANCELED);
            case COOKED, CANCELED, SOLD_OUT -> Set.of();
        };
    }

    public Boolean canTransitionTo(OrderDetailStatus status){
        return this.nextValidStatuses().contains(status);
    }
}

@Entity
@Table(name = "food_orders")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class FoodOrderEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private FoodOrderStatus status;

    @Column(name = "table_id")
    private Long tableId;

    @Column(name = "floor_id")
    private Long floorId;

    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "order_created_at")
    private Instant orderCreatedAt;


    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}

public enum FoodOrderStatus {
    WAITING, COMPLETED;
    
    public FoodOrderStatus nextValidStatuses() {
        return switch (this) {
            case WAITING -> COMPLETED;
            case COMPLETED -> null;
        };
    }

    public Boolean canTransitionTo(FoodOrderStatus status){
        return this.nextValidStatuses().equals(status);
    }
}


@Entity
@Table(name = "food_order_details")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class FoodOrderDetailEntity {
    @EmbeddedId
    private FoodOrderDetailId id;

    @Column(name = "food_name")
    private String foodName;

    @Column
    private int quantity;

    @Column
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    private DetailStatus status;
}


@Embeddable
@Data @NoArgsConstructor @AllArgsConstructor
public class FoodOrderDetailId {
    @Column(name = "food_order_id")
    private Long foodOrderId;

    @Column(name = "food_id")
    private Long foodId;
}


public enum DetailStatus {
    WAITING, SOLD_OUT, COOKED, CANCELLED;
    
    public Set<DetailStatus> nextValidStatuses() {
        return switch (this) {
            case WAITING -> Set.of(SOLD_OUT, COOKED, CANCELLED);
            case COOKED, SOLD_OUT, CANCELLED -> Set.of();
        };
    }

    public Boolean canTransitionTo(DetailStatus status){
        return this.nextValidStatuses().contains(status);
    }
}

@Entity
@Table(name = "reservations")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReserveEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_phone", nullable = false)
    private String customerPhone;

    @Column(name = "customer_name", nullable = false)
    private String customerName;

    @Column(name = "restaurant_id", nullable = false)
    private Long restaurantId;
    
    @Column(name = "floor_id", nullable = false)
     private Long floorId;

    @Column(name = "table_id", nullable = false)
    private Long tableId;

    @Column(name = "checkin", nullable = false)
    private Instant checkin;

    @Column(name = "number_of_guests", nullable = false)
    private int numberOfGuests;

    @Column
    private String note;

    @Column
    @Enumerated(EnumType.STRING)
    private ReserveStatus status;

    @Column(name = "employee_id")
    private String employeeId;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}



public enum ReserveStatus {
    CONFIRMED, CHECKED_IN, CANCELLED;

    public Set<ReserveStatus> nextValidStatus(){
        return switch (this) {
            case CONFIRMED -> Set.of(CHECKED_IN, CANCELLED);
            case CANCELLED, CHECKED_IN -> Set.of();
        };
    }

    public Boolean canTransitionTo(ReserveStatus reservationStatus){
        return this.nextValidStatus().contains(reservationStatus);
    }
}


@Entity
@Table(name = "customers")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class CustomerEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column
    private String fullName;

    @Column(unique = true)
    private String phone;

    @Column
    private String status;
}


@Entity
@Table(name = "loyalty_points")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class LoyaltyPointEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "customer_id", nullable = false)
    private CustomerEntity customer;

    @Column
    private int point;
}

```