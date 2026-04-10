const { admin, db, auth } = require('../config/firebase');

async function cleanupManagers() {
    console.log("Starting manager cleanup process...");
    
    const targetEmail = 'manager@gmail.com';
    const newName = 'Mohan Krishna';
    const newPassword = '123456';

    try {
        // 1. Get all staff with role 'Manager'
        const staffDocs = await db.collection("Staff").where("role", "==", "Manager").get();
        console.log(`Found ${staffDocs.size} total managers.`);

        for (const doc of staffDocs.docs) {
            const data = doc.data();
            const email = data.email;
            const uid = doc.id;

            if (email === targetEmail) {
                // Update target manager account
                console.log(`Updating target manager: ${email}`);
                
                // Update Firebase Auth
                await auth.updateUser(uid, {
                    password: newPassword,
                    displayName: newName
                });

                // Update Firestore Staff doc
                const parts = newName.split(' ');
                await db.collection("Staff").doc(uid).update({
                    name: newName,
                    firstName: parts[0],
                    lastName: parts.slice(1).join(' '),
                    mustChangePassword: false // Based on user feedback "No"
                });
                console.log(`✅ Updated ${email}`);
            } else {
                // Delete other manager accounts
                console.log(`Deleting manager: ${email} (${uid})`);
                
                try {
                    await auth.deleteUser(uid);
                } catch (e) {
                    console.error(`Error deleting user ${email} from Auth:`, e.message);
                }

                await db.collection("Staff").doc(uid).delete();
                console.log(`✅ Deleted ${email}`);
            }
        }

        // 2. Update every employee in DB to have 'Mohan Krishna' as manager
        console.log("Updating all employees' manager field to 'Mohan Krishna'...");
        const employeeDocs = await db.collection("employees").get();
        console.log(`Found ${employeeDocs.size} total employees.`);

        const batch = db.batch();
        employeeDocs.forEach(doc => {
            const ref = db.collection("employees").doc(doc.id);
            batch.update(ref, {
                manager: newName,
                "employeeData.manager": newName
            });
        });

        await batch.commit();
        console.log(`✅ Updated all employees.`);

        console.log("--- Cleanup process completed successfully. ---");
    } catch (error) {
        console.error("Cleanup process failed:", error);
    }
    process.exit();
}

cleanupManagers();
