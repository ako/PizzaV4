package demodata;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import com.mendix.core.Core;
import com.mendix.systemwideinterfaces.core.IContext;
import com.mendix.systemwideinterfaces.core.IMendixObject;
import com.mendix.systemwideinterfaces.core.meta.IMetaPrimitive;
import com.mendix.thirdparty.org.json.JSONArray;
import com.mendix.thirdparty.org.json.JSONObject;

/**
 * Loads the seed files of resources/demo-data. A JSON key fills the attribute with the same name (first letter in upper
 * case); differing names are listed per file. Times are relative to the moment of loading:
 * "T-00:01:50" is 1:50 minutes earlier, "D-6 23:05:36" is six days back at that store-local time.
 */
public final class SeedLoader {
  private static final ZoneId STORE_ZONE = ZoneId.of("America/Los_Angeles");
  private static final DateTimeFormatter LOCAL_MINUTE = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
  /** Deleted in this order: children before their parents, so nothing is looked up twice. */
  private static final String[] ENTITIES = {
      "Simulation.SimulationEvent", "Simulation.SimulationSettings", "Simulation.SimulatedCustomer",
      "Orders.OrderLineModifier", "Orders.OrderLine", "Orders.PaymentAttempt", "Orders.OrderStatusChange", "Orders.OrderLogEntry",
      "Orders.Courier", "Orders.CustomerOrder", "Orders.Oven", "Sales.CartLine", "Sales.Cart", "Sales.Coupon",
      "Catalog.RecipeItem", "Catalog.ProductSize", "Catalog.Product", "Catalog.MenuOption", "Catalog.Ingredient", "Catalog.Category",
      "Catalog.Allergen", "Store.DeliveryZone", "Store.StoreSettings" };
  /** Destination of each zone on the schematic map, in percent of width and height (SIM-04 5.2). */
  private static final Map<String, int[]> MAP_POSITIONS = Map.of(
      "94110", new int[] {50, 78}, "94103", new int[] {62, 38}, "94114", new int[] {28, 70}, "94107", new int[] {80, 72},
      "94102", new int[] {40, 32}, "94158", new int[] {82, 48}, "94117", new int[] {18, 42}, "94105", new int[] {76, 16});

  private final IContext context;
  private final Instant now = Instant.now();
  private final Path folder = Core.getConfiguration().getResourcesPath().toPath().resolve("demo-data");
  private final List<IMendixObject> created = new ArrayList<>();

  public SeedLoader(IContext context) {
    this.context = context;
  }

  /** Replaces all data and returns how many orders were removed. */
  public int replaceAll() {
    int removedOrders = 0;
    for (String entity : ENTITIES) {
      List<IMendixObject> old = Core.createXPathQuery("//" + entity).execute(context);
      if (!old.isEmpty()) {
        Core.delete(context, old);
      }
      if ("Orders.CustomerOrder".equals(entity)) {
        removedOrders = old.size();
      }
    }
    loadCatalog();
    loadStore();
    loadOrders();
    Core.commit(context, created);
    return removedOrders;
  }

  private void loadCatalog() {
    for (JSONObject record : records("allergens")) {
      set(create("Catalog.Allergen", record), "AllergenKey", record.getString("key"));
    }
    Map<String, IMendixObject> categories = loadByCode("categories", "Catalog.Category");
    Map<String, IMendixObject> ingredients = loadByCode("ingredients", "Catalog.Ingredient");
    Map<String, IMendixObject> options = new HashMap<>();
    for (JSONObject record : records("options")) {
      IMendixObject option = create("Catalog.MenuOption", record);
      set(option, "OptionKey", record.getString("key"));
      set(option, "OptionGroup", record.getString("group"));
      set(option, "IsAvailable", Boolean.TRUE);
      link(option, "Catalog.MenuOption_Ingredient", ingredients.get(record.optString("ingredientCode")));
      options.put(record.getString("code"), option);
    }
    Map<String, IMendixObject> products = new HashMap<>();
    for (JSONObject record : records("menu-items")) {
      IMendixObject product = create("Catalog.Product", record);
      set(product, "ImageFile", record.optString("imageFile").replaceFirst("^assets/", "/img/"));
      link(product, "Catalog.Product_Category", categories.get(record.getString("categoryCode")));
      link(product, "Catalog.Product_DefaultCrust", options.get(record.optString("defaultCrust")));
      link(product, "Catalog.Product_DefaultSauce", options.get(record.optString("defaultSauce")));
      link(product, "Catalog.Product_DefaultCheese", options.get(record.optString("defaultCheese")));
      products.put(record.getString("code"), product);
    }
    for (JSONObject record : records("product-sizes")) {
      link(create("Catalog.ProductSize", record), "Catalog.ProductSize_Product", products.get(record.getString("productCode")));
    }
    for (JSONObject record : records("recipe-items")) {
      IMendixObject item = create("Catalog.RecipeItem", record);
      link(item, "Catalog.RecipeItem_Product", products.get(record.getString("productCode")));
      link(item, "Catalog.RecipeItem_Ingredient", ingredients.get(record.getString("ingredientCode")));
    }
    loadByCode("coupons", "Sales.Coupon");
  }

  private void loadStore() {
    create("Store.StoreSettings", new JSONObject(read("store-settings")));
    JSONObject settings = new JSONObject(read("simulation-settings"));
    settings.put("speedFactor", Integer.parseInt(settings.getString("speedFactor").substring(1)));
    fill(create("Simulation.SimulationSettings", settings), settings.getJSONObject("durations"));
    for (JSONObject record : records("delivery-zones")) {
      IMendixObject zone = create("Store.DeliveryZone", record);
      int[] position = MAP_POSITIONS.getOrDefault(record.getString("zip"), new int[] {50, 50});
      set(zone, "MapX", position[0]);
      set(zone, "MapY", position[1]);
    }
    loadByCode("simulated-customers", "Simulation.SimulatedCustomer");
  }

  private void loadOrders() {
    Map<String, IMendixObject> ovens = loadByCode("ovens", "Orders.Oven");
    Map<String, IMendixObject> couriers = loadByCode("couriers", "Orders.Courier");
    Map<String, IMendixObject> orders = new HashMap<>();
    Map<String, String> servings = new HashMap<>();
    for (JSONObject size : records("product-sizes")) {
      servings.put(size.getString("productCode"), size.optString("servingDescription"));
    }
    for (JSONObject record : records("orders")) {
      IMendixObject order = create("Orders.CustomerOrder", record);
      set(order, "OrderType", record.getString("type"));
      set(order, "TrackingToken", randomToken());
      restartTimer(order, 0);
      link(order, "Orders.CustomerOrder_Oven", ovens.get(record.optString("oven")));
      link(order, "Orders.CustomerOrder_Courier", couriers.get(record.optString("courier")));
      orders.put(record.getString("displayNumber"), order);
      loadOrderDetails(record, order, servings);
    }
    for (JSONObject record : records("couriers")) {
      IMendixObject courier = couriers.get(record.getString("code"));
      restartTimer(courier, record.optInt("tripProgressPercent"));
      link(courier, "Orders.Courier_CurrentOrder", orders.get(record.optString("currentOrder")));
    }
  }

  private void loadOrderDetails(JSONObject record, IMendixObject order, Map<String, String> servings) {
    Map<String, String> kinds = Map.of("PZ", "PIZZA", "SD", "SIDE", "DR", "DRINK", "DS", "DESSERT");
    for (JSONObject lineRecord : objects(record.getJSONArray("lines"))) {
      IMendixObject line = create("Orders.OrderLine", lineRecord);
      String code = lineRecord.getString("productCode");
      set(line, "ProductKind", kinds.get(code.substring(0, 2)));
      link(line, "Orders.OrderLine_CustomerOrder", order);
      List<JSONObject> modifiers = objects(lineRecord.getJSONArray("modifiers"));
      set(line, "ModsText", modifiers.isEmpty() ? servings.get(code) : describe(lineRecord, modifiers));
      int position = 0;
      for (JSONObject modifierRecord : modifiers) {
        IMendixObject modifier = create("Orders.OrderLineModifier", modifierRecord);
        set(modifier, "ModifierType", modifierRecord.getString("type"));
        set(modifier, "ModifierKey", modifierRecord.getString("key"));
        set(modifier, "SortOrder", ++position);
        link(modifier, "Orders.OrderLineModifier_OrderLine", line);
      }
    }
    for (JSONObject attemptRecord : objects(record.getJSONArray("paymentAttempts"))) {
      IMendixObject attempt = create("Orders.PaymentAttempt", attemptRecord);
      if ("PROCESSING".equals(attemptRecord.getString("status"))) {
        set(attempt, "StartedAt", Date.from(now));
      }
      link(attempt, "Orders.PaymentAttempt_CustomerOrder", order);
    }
    for (JSONObject changeRecord : objects(record.getJSONArray("statusChanges"))) {
      link(create("Orders.OrderStatusChange", changeRecord), "Orders.OrderStatusChange_CustomerOrder", order);
    }
    for (JSONObject logRecord : objects(record.getJSONArray("logEntries"))) {
      link(create("Orders.OrderLogEntry", logRecord), "Orders.OrderLogEntry_CustomerOrder", order);
    }
  }

  /** The same text Sales.DescribeLine gives for a cart line. */
  private static String describe(JSONObject line, List<JSONObject> modifiers) {
    StringBuilder text = new StringBuilder(line.getString("sizeLabel"));
    for (JSONObject modifier : modifiers) {
      String type = modifier.getString("type");
      if ("CRUST".equals(type) || (!"ADD".equals(type) && !"REMOVE".equals(type) && !modifier.getBoolean("isDefault"))) {
        text.append('\n').append(modifier.getString("name"));
      } else if ("ADD".equals(type)) {
        text.append("\n+ ").append(modifier.getString("name"));
      } else if ("REMOVE".equals(type)) {
        text.append("\n− ").append(modifier.getString("name"));
      }
    }
    return text.toString();
  }

  private String randomToken() {
    java.security.SecureRandom random = new java.security.SecureRandom();
    byte[] bytes = new byte[16];
    random.nextBytes(bytes);
    return java.util.HexFormat.of().formatHex(bytes);
  }

  private void restartTimer(IMendixObject object, int progressPercent) {
    set(object, "TimerProgress", BigDecimal.valueOf(progressPercent, 2));
    set(object, "TimerAnchorAt", Date.from(now));
  }

  private Map<String, IMendixObject> loadByCode(String file, String entity) {
    Map<String, IMendixObject> loaded = new HashMap<>();
    for (JSONObject record : records(file)) {
      loaded.put(record.getString("code"), create(entity, record));
    }
    return loaded;
  }

  private IMendixObject create(String entity, JSONObject record) {
    IMendixObject object = Core.instantiate(context, entity);
    fill(object, record);
    created.add(object);
    return object;
  }

  private void fill(IMendixObject object, JSONObject record) {
    for (Iterator<?> keys = record.keys(); keys.hasNext();) {
      String key = (String) keys.next();
      IMetaPrimitive attribute = object.getMetaObject().getMetaPrimitive(Character.toUpperCase(key.charAt(0)) + key.substring(1));
      if (attribute != null && !record.isNull(key)) {
        object.setValue(context, attribute.getName(), convert(attribute, record.get(key)));
      }
    }
  }

  private Object convert(IMetaPrimitive attribute, Object value) {
    switch (attribute.getType()) {
      case Boolean:
        return value;
      case Integer:
        return ((Number) value).intValue();
      case Decimal:
        return new BigDecimal(value.toString());
      case DateTime:
        return Date.from(toInstant(value.toString()));
      default:
        return value instanceof JSONArray ? ((JSONArray) value).join("|").replace("\"", "") : value.toString();
    }
  }

  private Instant toInstant(String text) {
    if (text.startsWith("T-")) {
      String[] parts = text.substring(2).split(":");
      return now.minus(Duration.ofHours(Long.parseLong(parts[0])).plusMinutes(Long.parseLong(parts[1])).plusSeconds(Long.parseLong(parts[2])));
    }
    if (text.startsWith("D-")) {
      String[] parts = text.substring(2).split(" ");
      return now.atZone(STORE_ZONE).toLocalDate().minusDays(Long.parseLong(parts[0])).atTime(LocalTime.parse(parts[1])).atZone(STORE_ZONE).toInstant();
    }
    return LocalDateTime.parse(text, LOCAL_MINUTE).atZone(STORE_ZONE).toInstant();
  }

  private void set(IMendixObject object, String attribute, Object value) {
    object.setValue(context, attribute, value);
  }

  private void link(IMendixObject from, String association, IMendixObject to) {
    if (to != null) {
      from.setValue(context, association, to.getId());
    }
  }

  private List<JSONObject> records(String file) {
    String text = read(file).trim();
    return objects(text.startsWith("[") ? new JSONArray(text) : new JSONObject(text).getJSONArray(file));
  }

  private static List<JSONObject> objects(JSONArray array) {
    List<JSONObject> list = new ArrayList<>();
    for (int index = 0; index < array.length(); index++) {
      list.add(array.getJSONObject(index));
    }
    return list;
  }

  private String read(String file) {
    try {
      return new String(Files.readAllBytes(folder.resolve(file + ".json")), StandardCharsets.UTF_8);
    } catch (IOException problem) {
      throw new IllegalStateException("Seed file " + file + " cannot be read", problem);
    }
  }
}
