package simulation;

import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import com.mendix.core.Core;
import com.mendix.logging.ILogNode;
import com.mendix.systemwideinterfaces.core.IContext;
import com.mendix.systemwideinterfaces.core.IMendixObject;

/**
 * The heartbeat of the simulator. It only decides WHEN something is evaluated; what happens is modelled in the
 * microflows of this module. Every order, courier and step runs in its own transaction, so an error in one of them
 * never stops the others (NFR-19). A demo reset holds the same lock, so the two never overlap.
 */
public final class SimulationClock {
  private static final ILogNode LOG = Core.getLogger("Simulation");
  private static final long TICK_MILLISECONDS = 1000;
  private static final ReentrantLock LOCK = new ReentrantLock(true);
  private static volatile boolean resetting = false;
  private static ScheduledExecutorService executor;
  private static int lastOrderNumber = 0;

  private SimulationClock() {
  }

  /** Starts ticking; starting twice has no effect. */
  public static synchronized void start() {
    if (executor != null) {
      return;
    }
    executor = Executors.newSingleThreadScheduledExecutor(task -> {
      Thread thread = new Thread(task, "gitpizza-simulation");
      thread.setDaemon(true);
      return thread;
    });
    executor.scheduleWithFixedDelay(SimulationClock::tick, TICK_MILLISECONDS, TICK_MILLISECONDS, TimeUnit.MILLISECONDS);
  }

  public static boolean isResetting() {
    return resetting;
  }

  /** Runs the work of a demo reset while the simulator stands still. Returns false when a reset is already running. */
  public static boolean runExclusively(Runnable work) {
    if (resetting) {
      return false;
    }
    LOCK.lock();
    resetting = true;
    try {
      work.run();
      return true;
    } finally {
      resetting = false;
      LOCK.unlock();
    }
  }

  /** The next free order number: one above the highest one stored or handed out. */
  public static synchronized int nextOrderNumber(IContext context) {
    List<IMendixObject> highest = Core.createXPathQuery("//Orders.CustomerOrder")
        .addSort("OrderNumber", false).setAmount(1).execute(context);
    int stored = highest.isEmpty() ? 1000 : (Integer) highest.get(0).getValue(context, "OrderNumber");
    lastOrderNumber = Math.max(stored, lastOrderNumber) + 1;
    return lastOrderNumber;
  }

  /** After a reset the numbering continues behind the seed orders. */
  public static synchronized void restartOrderNumbers() {
    lastOrderNumber = 0;
  }

  private static void tick() {
    if (!LOCK.tryLock()) {
      return;
    }
    try {
      forEach("Simulation.GetRunningOrders", "Simulation.AdvanceOrder", "RunningOrder");
      forEach("Simulation.GetMovingCouriers", "Simulation.AdvanceCourier", "Courier");
      whileTrue("Simulation.StartNextBake");
      whileTrue("Simulation.AssignNextCourier");
      whileTrue("Simulation.SpawnOrder");
    } catch (Throwable problem) {
      LOG.error("Simulator tick failed", problem);
    } finally {
      LOCK.unlock();
    }
  }

  private static void forEach(String listMicroflow, String stepMicroflow, String parameter) {
    List<IMendixObject> items = Core.microflowCall(listMicroflow).execute(Core.createSystemContext());
    for (IMendixObject item : items) {
      try {
        Core.microflowCall(stepMicroflow).inTransaction(true).withParam(parameter, item).execute(Core.createSystemContext());
      } catch (Exception problem) {
        LOG.error(stepMicroflow + " failed for one record; the others continue", problem);
      }
    }
  }

  private static void whileTrue(String stepMicroflow) {
    try {
      int steps = 0;
      while (steps < 20 && Boolean.TRUE.equals(Core.microflowCall(stepMicroflow).inTransaction(true).execute(Core.createSystemContext()))) {
        steps++;
      }
    } catch (Exception problem) {
      LOG.error(stepMicroflow + " failed; it is tried again on the next tick", problem);
    }
  }
}
