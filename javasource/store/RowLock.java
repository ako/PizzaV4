package store;

import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.List;

import com.mendix.core.Core;
import com.mendix.systemwideinterfaces.MendixRuntimeException;
import com.mendix.systemwideinterfaces.core.IContext;
import com.mendix.systemwideinterfaces.core.IMendixObject;

/**
 * Lets requests that change the same record wait for each other. The lock ends with the transaction. Without it
 * the runtime refuses the second save, because the record was modified in the meantime (optimistic locking).
 */
public final class RowLock {
	private RowLock() {
	}

	/** Locks the record and returns it as it is now; null when it does not exist (any more). */
	public static IMendixObject lock(IContext context, IMendixObject record) {
		if (record == null) {
			return null;
		}
		// The table name comes from the model, never from a request.
		String query = "SELECT id FROM " + Core.getDatabaseTableName(record.getMetaObject()) + " WHERE id = ? FOR UPDATE";
		Core.dataStorage().executeWithConnection(context, connection -> {
			try (PreparedStatement statement = connection.prepareStatement(query)) {
				statement.setLong(1, record.getId().toLong());
				statement.executeQuery().close();
				return true;
			} catch (SQLException e) {
				throw new MendixRuntimeException("The record could not be locked", e);
			}
		});
		List<IMendixObject> current = Core.createXPathQuery("//" + record.getType() + "[id = $id]").setVariable("id", record.getId()).execute(context);
		return current.isEmpty() ? null : current.get(0);
	}
}
