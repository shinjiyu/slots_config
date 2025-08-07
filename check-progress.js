const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('slot_combinations.db', sqlite3.OPEN_READONLY, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        return;
    }
    
    console.log('Connected to SQLite database for progress check');
    
    // Check current record count
    db.get("SELECT COUNT(*) as count FROM combinations", (err, row) => {
        if (err) {
            console.error('Error querying combinations:', err.message);
        } else {
            console.log('Current combinations in database:', row.count.toLocaleString());
        }
        
        // Check zero connection count
        db.get(`SELECT COUNT(*) as zero_count FROM combinations 
                WHERE group1 = 0 OR group2 = 0 OR group3 = 0 OR group4 = 0`, (err, row) => {
            if (err) {
                console.error('Error querying zero connections:', err.message);
            } else {
                console.log('Zero connection combinations:', row.zero_count.toLocaleString());
                
                const remaining = 57596266 - row.zero_count;
                const timeRemaining = Math.round(remaining / 30000);
                console.log('Estimated remaining:', remaining.toLocaleString());
                console.log('Estimated time remaining:', Math.round(timeRemaining / 60), 'minutes');
            }
            
            db.close();
        });
    });
});