const sql = require("mssql");
const { connectDB } = require("../DB");

let Log_ID;
async function GetLogID1(req, res){
  const {id}=req.params;
  Log_ID=id;
  res.json("Success")
}

// إضافة صالة جديدة
async function AddLounge(req, res) {
  const {
    Name,
    Address,
    Latetude,
    Longtude,
    Description,
    Has_car,
    Mobile,
    Phone,
    Max_Of_Guest,
    Price_Of_One_Guest,
    Price_Of_Services,
    Total_Price,
    Admin_ID,
  } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Name", sql.VarChar, Name)
      .input("Address", sql.VarChar, Address)
      .input("Latetude", sql.Float, Latetude)
      .input("Longtude", sql.Float, Longtude)
      .input("Description", sql.VarChar, Description)
      .input("Has_car", sql.Int, Has_car)
      .input("Mobile", sql.VarChar, Mobile)
      .input("Phone", sql.VarChar, Phone)
      .input("Max_Of_Guest", sql.Int, Max_Of_Guest)
      .input("Price_Of_One_Guest", sql.Money, Price_Of_One_Guest)
      .input("Price_Of_Services", sql.Money, Price_Of_Services)
      .input("Total_Price", sql.Money, Total_Price)
      .input("Admin_ID", sql.Int, Admin_ID)
      .input("Status", sql.Int, 1).query(`
                INSERT INTO Lounges (
                    Name, Address, Latetude, Longtude, Description, Has_car,
                    Mobile, Phone, Max_Of_Guest,
                    Price_Of_One_Guest, Price_Of_Services, Total_Price,
                    Admin_ID,Status
                )
                OUTPUT INSERTED.*
                VALUES (
                    @Name, @Address, @Latetude, @Longtude, @Description, @Has_car,
                    @Mobile, @Phone, @Max_Of_Guest,
                    @Price_Of_One_Guest, @Price_Of_Services, @Total_Price,
                    @Admin_ID,@Status
                )
            `);

    await pool
      .request()
      .input("Lounge_ID", sql.Int, result.recordset[0].ID)
      .input("Src_Image", sql.VarChar, "nulllll").query(`
    INSERT INTO Images360 (Src_Image, Lounge_ID)
    VALUES (@Src_Image, @Lounge_ID)
  `);

    res.send(result.recordset[0]);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Add Loune` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddLounge API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء إضافة الصالة");
  }
}

//تعديل صالة معينة
async function UpdateLounge(req, res) {
  const loungeID = req.params.loungeID;

  const {
    Name,
    Address,
    Latetude,
    Longtude,
    Description,
    Has_car,
    Mobile,
    Phone,
    Max_Of_Guest,
    Price_Of_One_Guest,
    Price_Of_Services,
    Total_Price,
    Admin_ID,
  } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, loungeID)
      .input("Name", sql.VarChar, Name)
      .input("Address", sql.VarChar, Address)
      .input("Latetude", sql.Float, Latetude)
      .input("Longtude", sql.Float, Longtude)
      .input("Description", sql.VarChar, Description)
      .input("Has_car", sql.Int, Has_car)
      .input("Mobile", sql.VarChar, Mobile)
      .input("Phone", sql.VarChar, Phone)
      .input("Max_Of_Guest", sql.Int, Max_Of_Guest)
      .input("Price_Of_One_Guest", sql.Money, Price_Of_One_Guest)
      .input("Price_Of_Services", sql.Money, Price_Of_Services)
      .input("Total_Price", sql.Money, Total_Price)
      .input("Admin_ID", sql.Int, Admin_ID).query(`
                UPDATE Lounges SET
                    Name = @Name,
                    Address = @Address,
                    Latetude = @Latetude,
                    Longtude = @Longtude,
                    Description = @Description,
                    Has_car = @Has_car,
                    Mobile = @Mobile,
                    Phone = @Phone,
                    Max_Of_Guest = @Max_Of_Guest,
                    Price_Of_One_Guest = @Price_Of_One_Guest,
                    Price_Of_Services = @Price_Of_Services,
                    Total_Price = @Total_Price,
                    Admin_ID = @Admin_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).send("لم يتم العثور على صالة بهذا الرقم");
    }

    res.send("تم تعديل بيانات الصالة بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Lougne` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateLounge API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء تعديل بيانات الصالة");
  }
}

//إلغاء تفعيل صالة عوضاً عن حذفها بشكل نهائي
async function InActiveLounge(req, res) {
  const loungeID = req.params.loungeID;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, loungeID)
      .input("Status", sql.Int, 0).query(`
                UPDATE Lounges
                SET Status = @Status
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).send("لم يتم العثور على صالة بهذا الرقم");
    }

    res.send("تم تغيير حالة الصالة إلى NotActive بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Active Lougne` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "InActiveLounge API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء تعديل حالة الصالة");
  }
}

//عرض جميع الصالات
async function SelectAllLounge(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
            SELECT 
                L.ID,
                L.Name,
                L.Admin_ID,
                L.Address,
                L.Latetude,
                L.Longtude,
                L.Description,
                L.Has_car,
                L.Mobile,
                L.Phone,
                L.Max_Of_Guest,
                L.Price_Of_One_Guest,
                L.Price_Of_Services,
                L.Total_Price,
                A.Last_Name ,
                A.First_Name AS Admin_Name,

                CASE 
                    WHEN L.Status = 1 THEN 'Active'
                    WHEN L.Status = 0 THEN 'InActive'
                    ELSE 'Unknown'
                END AS Status
            FROM Lounges L
            LEFT JOIN Users A
                ON L.Admin_ID = A.ID
                WHERE L.Status = 1
        `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Lounge` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "SelectAllLounge API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب بيانات الصالات");
  }
}

// عرض جميع الصالات التي يمتلكها ادمن واحد
async function SelectAllLoungeToServiceAdmin(req, res) {
  const adminID = req.params.adminID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("AdminID", sql.Int, adminID)
      .query(`
                SELECT 
                    L.ID,
                    L.Name,
                    L.Address,
                    L.Latetude,
                    L.Longtude,
                    L.Description,
                    L.Has_car,
                    L.Mobile,
                    L.Phone,
                    L.Max_Of_Guest,
                    L.Price_Of_One_Guest,
                    L.Price_Of_Services,
                    L.Total_Price,

                    A.Name AS Admin_Name,

                    CASE 
                        WHEN L.Status = 1 THEN 'Active'
                        WHEN L.Status = 0 THEN 'InActive'
                        ELSE 'Unknown'
                    END AS Status

                FROM Lounge L
                LEFT JOIN Admins A ON L.Admin_ID = A.ID
                WHERE L.Admin_ID = @AdminID AND L.Status = 1
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select All Lounge To Service Admin` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "SelectAllLoungeToServiceAdmin API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب بيانات الصالات");
  }
}

//  إضافة صور جديدة
async function AddLoungeImage(req, res) {
  const { Src_Image, Lounge_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Lounge_ID", sql.Int, Lounge_ID).query(`
                INSERT INTO Lounge_Images (Src_Image, Lounge_ID)
                VALUES (@Src_Image, @Lounge_ID)
            `);

    res.send("تمت إضافة صورة الصالة بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Add Lounge Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddLoungeImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور
async function UpdateLoungeImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Lounge_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Lounge_ID", sql.Int, Lounge_ID).query(`
                UPDATE Lounge_Images
                SET Src_Image = @Src_Image,
                    Lounge_ID = @Lounge_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("الصورة غير موجودة");

    res.send("تم تعديل صورة الصالة بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Lounge Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateLoungeImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور
async function DeleteLoungeImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Lounge_Images
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("الصورة غير موجودة");

    res.send("تم حذف صورة الصالة بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Lounge Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteLoungeImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
      
  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء حذف الصورة");
  }
}

//  عرض صور
async function ShowLoungeImage(req, res) {
  const loungeID = req.params.loungeID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("LoungeID", sql.Int, loungeID)
      .query(`
                SELECT *
                FROM Lounge_Images
                WHERE Lounge_ID = @LoungeID
            `);
    const images = result.recordset.flatMap((row) => {
      try {
        return { Path: JSON.parse(row.Src_Image), ID: row.ID };
      } catch (e) {
        return [];
      }
    });

    res.json(images);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Lounge Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowLoungeImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب صور الصالة");
  }
}

async function ShowLounge360(req, res) {
  const loungeID = req.params.loungeID;

  try {
    const pool = await connectDB();
    const result = await pool.request().input("LoungeID", sql.Int, loungeID)
      .query(`
                SELECT *
                FROM Images360
                WHERE Lounge_ID = @LoungeID
            `);
    const images = result.recordset.flatMap((row) => {
      try {
        return { Path: JSON.parse(row.Src_Image), ID: row.ID };
      } catch (e) {
        return [];
      }
    });

    res.json(images);

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Lounge 360` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowLounge360 API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب صور 360 للصالة");
  }
}

// Home page - Get 3 lounges

async function Get3Lounges(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedLounges AS (
        SELECT
            L.ID,
            L.Name,
            L.Address,
            L.Latetude,
            L.Longtude,
            L.Description,
            L.Has_car,
            L.Mobile,
            L.Phone,
            L.Max_Of_Guest,
            L.Price_Of_One_Guest,
            L.Price_Of_Services,
            L.Total_Price,
            A.First_Name AS Admin_Name,
            LI.Src_Image AS Image,
            ROW_NUMBER() OVER (
              PARTITION BY L.ID
              ORDER BY LI.ID
            ) AS rn
        FROM Lounges L
        LEFT JOIN Users A ON L.Admin_ID = A.ID
        LEFT JOIN Lounge_Images LI ON L.ID = LI.Lounge_ID
        WHERE L.Status = 1
      )
      SELECT *
      FROM RankedLounges
      WHERE rn = 1
      ORDER BY Total_Price ASC
    `);

    // ✨ هنا فقط نأخذ 3
    res.json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب بيانات الصالات");
  }
}

async function Get3WeddingDresses(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedWeddingDresses AS (
        SELECT
          W.ID,
          W.Fabric_Type,
          W.Size,
          W.Type,
          CASE WHEN W.Rent = 1 THEN 'Yes' ELSE 'No' END AS Rent,
          CASE WHEN W.Buy = 1 THEN 'Yes' ELSE 'No' END AS Buy,
          W.Rent_Price,
          W.Buy_Price,
          W.Bridal_Veil_Length,
          W.Bridal_Veil_Fabric_Type,
          SC.Name AS Center_Name,
          WI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY W.ID
            ORDER BY WI.ID
          ) AS rn
        FROM Wedding_Dress W
        LEFT JOIN Services_Centers SC
          ON W.Center_ID = SC.ID
        LEFT JOIN Wedding_Dress_Images WI
          ON W.ID = WI.Wedding_Dress_ID
        WHERE W.Status = 1
      )
      SELECT *
      FROM RankedWeddingDresses
      WHERE rn = 1
      ORDER BY Rent_Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب فساتين الزفاف",
      error: err.message,
    });
  }
}

async function Get3WeddingSuits(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedWeddingSuits AS (
        SELECT
          WS.ID,
          WS.Fabric_Type,
          WS.Type,
          WS.Color,
          WS.Price,
          WS.Size,
          SC.Name AS Center_Name,
          WSI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY WS.ID
            ORDER BY WSI.ID
          ) AS rn
        FROM Wedding_Suit WS
        LEFT JOIN Services_Centers SC
          ON WS.Center_ID = SC.ID
        LEFT JOIN Wedding_Suit_Images WSI
          ON WS.ID = WSI.Wedding_Suit_ID
        WHERE WS.Status = 1
      )
      SELECT *
      FROM RankedWeddingSuits
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بدلات الزفاف",
      error: err.message,
    });
  }
}

async function Get3Flowers(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedFlowers AS (
        SELECT
          F.ID,
          F.Name,
          F.Type,
          F.Color,
          F.Price,
          SC.Name AS Center_Name,
          FI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY F.ID
            ORDER BY FI.ID
          ) AS rn
        FROM Flowers F
        LEFT JOIN Services_Centers SC
          ON F.Center_ID = SC.ID
        LEFT JOIN Flowers_Images FI
          ON F.ID = FI.Flower_ID
        WHERE F.Status = 1
      )
      SELECT *
      FROM RankedFlowers
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب الباقات",
      error: err.message,
    });
  }
}

async function Get3HairModels(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedHairModels AS (
        SELECT
          H.ID,
          H.Name,
          H.Type,
          H.Price,
          SC.Name AS Center_Name,
          HI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY H.ID
            ORDER BY HI.ID
          ) AS rn
        FROM Hair_Models H
        LEFT JOIN Services_Centers SC
          ON H.Center_ID = SC.ID
        LEFT JOIN Hair_Models_Images HI
          ON H.ID = HI.Hair_Model_ID
        WHERE H.Status = 1
      )
      SELECT *
      FROM RankedHairModels
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب تسريحات الشعر",
      error: err.message,
    });
  }
}

// Detaile Lounge

async function GetLoungeById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("id", id).query(`
        SELECT
          L.ID,
          L.Name,
          L.Address,
          L.Latetude,
          L.Longtude,
          L.Description,
          L.Has_car,
          L.Mobile,
          L.Phone,
          L.Max_Of_Guest,
          L.Price_Of_One_Guest,
          L.Price_Of_Services,
          L.Total_Price,
          A.First_Name AS Admin_Name,
          LI.Src_Image AS Image
        FROM Lounges L
        LEFT JOIN Users A ON L.Admin_ID = A.ID
        LEFT JOIN Lounge_Images LI ON L.ID = LI.Lounge_ID
        WHERE L.Status = 1 AND L.ID = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Lounge not found" });
    }

    const lounge = {
      ...result.recordset[0],
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(lounge);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Lounge By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetLoungeById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات الصالة");
  }
}

async function GetServiceCenterById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("id", id).query(`
        SELECT
          SC.ID,
          SC.Name,
          SC.Address,
          SC.Latetude,
          SC.Longtude,
          SC.Description,
          SC.Mobile,
          SC.Phone,
          SC.Status,
          CT.Name AS Center_Type,
          U.First_Name AS Admin_Name,
          CI.Src_Image AS Image
        FROM Services_Centers SC
        LEFT JOIN Users U
          ON SC.Admin_ID = U.ID
        LEFT JOIN Center_Type CT
          ON SC.Center_Type = CT.ID
        LEFT JOIN Center_Images CI
          ON SC.ID = CI.Center_ID AND CI.Status = 1
        WHERE SC.Status = 1 AND SC.ID = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Service Center not found" });
    }

    const center = {
      ID: result.recordset[0].ID,
      Name: result.recordset[0].Name,
      Address: result.recordset[0].Address,
      Latetude: result.recordset[0].Latetude,
      Longtude: result.recordset[0].Longtude,
      Description: result.recordset[0].Description,
      Mobile: result.recordset[0].Mobile,
      Phone: result.recordset[0].Phone,
      Status: result.recordset[0].Status,
      Center_Type: result.recordset[0].Center_Type,
      Admin_Name: result.recordset[0].Admin_Name,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(center);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Service Center By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetServiceCenterById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات مركز الخدمة");
  }
}

async function GetLounge360ById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("id", id).query(`
      SELECT
        L360.ID,
        L360.Src_Image AS Image360
      FROM Images360 L360
      WHERE L360.Lounge_ID = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "360 image not found" });
    }

    // نعيد الصور كمصفوفة
    const images360 = result.recordset.map((r) => r.Image360).filter(Boolean);

    res.status(200).json({ Images360: images360 });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Lounge 360 By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetLounge360ById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور 360 للصالة");
  }
}

async function GetCarById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("id", id).query(`
        SELECT
          C.ID,
          C.Name,
          C.Number,
          C.Color,
          C.Price,
          C.Status,
          C.Center_ID,
          SC.Name AS Center_Name,
          CI.Src_Image AS Image
        FROM Cars C
        LEFT JOIN Cars_Images CI
          ON C.ID = CI.Car_ID AND CI.Status = 1
        LEFT JOIN Services_Centers SC
          ON C.Center_ID = SC.ID
        WHERE C.Status = 1 AND C.ID = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Car not found" });
    }

    const car = {
      ID: result.recordset[0].ID,
      Name: result.recordset[0].Name,
      Number: result.recordset[0].Number,
      Color: result.recordset[0].Color,
      Price: result.recordset[0].Price,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(car);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Car By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetCarById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات السيارة");
  }
}

async function GetAccessoryById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("id", id).query(`
        SELECT
          A.ID,
          A.Type,
          A.Pieces,
          A.Price,
          A.Status,
          A.Center_ID,
          SC.Name AS Center_Name,
          AI.Src_Image AS Image
        FROM Accessories A
        LEFT JOIN Accessories_Images AI
          ON A.ID = AI.Accessory_ID AND AI.Status = 1
        LEFT JOIN Services_Centers SC
          ON A.Center_ID = SC.ID
        WHERE A.Status = 1 AND A.ID = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Accessory not found" });
    }

    const accessory = {
      ID: result.recordset[0].ID,
      Type: result.recordset[0].Type,
      Pieces: result.recordset[0].Pieces,
      Price: result.recordset[0].Price,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(accessory);
    
    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Accessory By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetAccessoryById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات الإكسسوارات");
  }
}

async function GetShoeById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("id", id).query(`
      SELECT
        S.ID,
        S.Type,
        S.Color,
        S.Size,
        S.Price,
        S.Status,
        S.Center_ID,
        SC.Name AS Center_Name,
        SI.Src_Image AS Image
      FROM Shoes S
      LEFT JOIN Shoes_Images SI
        ON S.ID = SI.Shoes_ID AND SI.Status = 1
      LEFT JOIN Services_Centers SC
        ON S.Center_ID = SC.ID
      WHERE S.Status = 1 AND S.ID = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Shoe not found" });
    }

    const shoe = {
      ID: result.recordset[0].ID,
      Type: result.recordset[0].Type,
      Color: result.recordset[0].Color,
      Size: result.recordset[0].Size,
      Price: result.recordset[0].Price,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(shoe);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Shoes By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetShoesById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
      
  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات الأحذية");
  }
}

async function GetDressById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    // جلب البيانات من جدول Dress مع الصور والمركز
    const result = await pool.request().input("id", id).query(`
      SELECT
        D.ID,
        D.Fabric_Type,
        D.Size,
        D.Rent,
        D.Buy,
        D.Rent_Price,
        D.Buy_Price,
        D.Color,
        D.Length,
        D.Center_ID,
        D.Status,
        SC.Name AS Center_Name,
        DI.Src_Image AS Image
      FROM Dress D
      LEFT JOIN Dress_Images DI
        ON D.ID = DI.Dress_ID AND DI.Status = 1
      LEFT JOIN Services_Centers SC
        ON D.Center_ID = SC.ID
      WHERE D.Status = 1 AND D.ID = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Dress not found" });
    }

    const dress = {
      ID: result.recordset[0].ID,
      Fabric_Type: result.recordset[0].Fabric_Type,
      Size: result.recordset[0].Size,
      Rent: result.recordset[0].Rent,
      Buy: result.recordset[0].Buy,
      Rent_Price: result.recordset[0].Rent_Price,
      Buy_Price: result.recordset[0].Buy_Price,
      Color: result.recordset[0].Color,
      Length: result.recordset[0].Length,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(dress);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Dress By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetDressById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات الفستان");
  }
}

async function GetWeddingDressById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    // جلب البيانات من جدول Wedding_Dress مع الصور والمركز
    const result = await pool.request().input("id", id).query(`
      SELECT
        WD.ID,
        WD.Fabric_Type,
        WD.Size,
        WD.Type,
        WD.Rent,
        WD.Buy,
        WD.Rent_Price,
        WD.Buy_Price,
        WD.Bridal_Veil_Length,
        WD.Bridal_Veil_Fabric_Type,
        WD.Status,
        WD.Center_ID,
        SC.Name AS Center_Name,
        WDI.Src_Image AS Image
      FROM Wedding_Dress WD
      LEFT JOIN Wedding_Dress_Images WDI
        ON WD.ID = WDI.Wedding_Dress_ID AND WDI.Status = 1
      LEFT JOIN Services_Centers SC
        ON WD.Center_ID = SC.ID
      WHERE WD.Status = 1 AND WD.ID = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Wedding Dress not found" });
    }

    const dress = {
      ID: result.recordset[0].ID,
      Fabric_Type: result.recordset[0].Fabric_Type,
      Size: result.recordset[0].Size,
      Type: result.recordset[0].Type,
      Rent: result.recordset[0].Rent,
      Buy: result.recordset[0].Buy,
      Rent_Price: result.recordset[0].Rent_Price,
      Buy_Price: result.recordset[0].Buy_Price,
      Bridal_Veil_Length: result.recordset[0].Bridal_Veil_Length,
      Bridal_Veil_Fabric_Type: result.recordset[0].Bridal_Veil_Fabric_Type,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(dress);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Wedding Dress By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetWeddingDressById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات الفستان");
  }
}

async function GetWeddingSuitById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    // جلب بيانات Wedding_Suit مع الصور والمركز
    const result = await pool.request().input("id", id).query(`
      SELECT
        WS.ID,
        WS.Fabric_Type,
        WS.Type,
        WS.Color,
        WS.Price,
        WS.Size,
        WS.Status,
        WS.Center_ID,
        SC.Name AS Center_Name,
        WSI.Src_Image AS Image
      FROM Wedding_Suit WS
      LEFT JOIN Wedding_Suit_Images WSI
        ON WS.ID = WSI.Wedding_Suit_ID AND WSI.Status = 1
      LEFT JOIN Services_Centers SC
        ON WS.Center_ID = SC.ID
      WHERE WS.Status = 1 AND WS.ID = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Wedding Suit not found" });
    }

    const suit = {
      ID: result.recordset[0].ID,
      Fabric_Type: result.recordset[0].Fabric_Type,
      Type: result.recordset[0].Type,
      Color: result.recordset[0].Color,
      Price: result.recordset[0].Price,
      Size: result.recordset[0].Size,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(suit);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Wedding Suit By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetWeddingSuitById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات البذلة");
  }
}

async function GetFlowerById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    // جلب بيانات Flower مع الصور والمركز
    const result = await pool.request().input("id", id).query(`
      SELECT
        F.ID,
        F.Name,
        F.Type,
        F.Color,
        F.Price,
        F.Status,
        F.Center_ID,
        SC.Name AS Center_Name,
        FI.Src_Image AS Image
      FROM Flowers F
      LEFT JOIN Flowers_Images FI
        ON F.ID = FI.Flower_ID AND FI.Status = 1
      LEFT JOIN Services_Centers SC
        ON F.Center_ID = SC.ID
      WHERE F.Status = 1 AND F.ID = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Flower not found" });
    }

    const flower = {
      ID: result.recordset[0].ID,
      Name: result.recordset[0].Name,
      Type: result.recordset[0].Type,
      Color: result.recordset[0].Color,
      Price: result.recordset[0].Price,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(flower);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Flower By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetFlwoerById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات الزهرة");
  }
}

async function GetHairModelById(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    // جلب بيانات Hair_Models مع الصور والمركز
    const result = await pool.request().input("id", id).query(`
      SELECT
        HM.ID,
        HM.Type,
        HM.Price,
        HM.Name,
        HM.Status,
        HM.Center_ID,
        SC.Name AS Center_Name,
        HMI.Src_Image AS Image
      FROM Hair_Models HM
      LEFT JOIN Hair_Models_Images HMI
        ON HM.ID = HMI.Hair_Model_ID AND HMI.Status = 1
      LEFT JOIN Services_Centers SC
        ON HM.Center_ID = SC.ID
      WHERE HM.Status = 1 AND HM.ID = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Hair Model not found" });
    }

    const hairModel = {
      ID: result.recordset[0].ID,
      Type: result.recordset[0].Type,
      Name: result.recordset[0].Name,
      Price: result.recordset[0].Price,
      Status: result.recordset[0].Status,
      Center_Name: result.recordset[0].Center_Name,
      Center_ID: result.recordset[0].Center_ID,
      Images: result.recordset.map((r) => r.Image).filter(Boolean),
    };

    res.status(200).json(hairModel);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Hair Model By Id` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetHairModelById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب بيانات موديل الشعر");
  }
}

// Full page routes

async function GetLounges(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedLounges AS (
        SELECT
            L.ID,
            L.Name,
            L.Address,
            L.Latetude,
            L.Longtude,
            L.Description,
            L.Has_car,
            L.Mobile,
            L.Phone,
            L.Max_Of_Guest,
            L.Price_Of_One_Guest,
            L.Price_Of_Services,
            L.Total_Price,
            A.First_Name AS Admin_Name,
            LI.Src_Image AS Image,
            ROW_NUMBER() OVER (
              PARTITION BY L.ID
              ORDER BY LI.ID
            ) AS rn
        FROM Lounges L
        LEFT JOIN Users A ON L.Admin_ID = A.ID
        LEFT JOIN Lounge_Images LI ON L.ID = LI.Lounge_ID
        WHERE L.Status = 1
      )
      SELECT *
      FROM RankedLounges
      WHERE rn = 1
      ORDER BY Total_Price ASC
    `);

    // ✨ هنا فقط نأخذ 3
    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Lounge` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetLounge API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب بيانات الصالات");
  }
}

async function GetServiceCenters(req, res) {
  const { type } = req.query;

  try {
    const pool = await connectDB();
    const request = pool.request();

    let query = `
      WITH RankedCenters AS (
        SELECT
          SC.ID,
          SC.Name,
          SC.Address,
          SC.Latetude,
          SC.Longtude,
          SC.Description,
          SC.Mobile,
          SC.Phone,
          CT.Name AS Center_Type,
          U.First_Name AS Admin_Name,
          CI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY SC.ID
            ORDER BY CI.ID
          ) AS rn
        FROM Services_Centers SC
        LEFT JOIN Users U 
          ON SC.Admin_ID = U.ID
        LEFT JOIN Center_Type CT 
          ON SC.Center_Type = CT.ID
        LEFT JOIN Center_Images CI
          ON SC.ID = CI.Center_ID
        WHERE SC.Status = 1
    `;

    if (type) {
      query += ` AND CT.Name = @type`;
      request.input("type", type);
    }

    query += `
      )
      SELECT *
      FROM RankedCenters
      WHERE rn = 1
      ORDER BY ID DESC
    `;

    const result = await request.query(query);
    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetServiceCenters API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب بيانات مراكز الخدمات");
  }
}

async function GetWeddingDresses(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedWeddingDresses AS (
        SELECT
          W.ID,
          W.Fabric_Type,
          W.Size,
          W.Type,
          CASE WHEN W.Rent = 1 THEN 'Yes' ELSE 'No' END AS Rent,
          CASE WHEN W.Buy = 1 THEN 'Yes' ELSE 'No' END AS Buy,
          W.Rent_Price,
          W.Buy_Price,
          W.Bridal_Veil_Length,
          W.Bridal_Veil_Fabric_Type,
          SC.Name AS Center_Name,
          WI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY W.ID
            ORDER BY WI.ID
          ) AS rn
        FROM Wedding_Dress W
        LEFT JOIN Services_Centers SC
          ON W.Center_ID = SC.ID
        LEFT JOIN Wedding_Dress_Images WI
          ON W.ID = WI.Wedding_Dress_ID
        WHERE W.Status = 1
      )
      SELECT *
      FROM RankedWeddingDresses
      WHERE rn = 1
      ORDER BY Rent_Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Wedding Dresses` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetWeddingDresses API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب فساتين الزفاف",
      error: err.message,
    });
  }
}

async function GetWeddingSuits(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedWeddingSuits AS (
        SELECT
          WS.ID,
          WS.Fabric_Type,
          WS.Type,
          WS.Color,
          WS.Price,
          WS.Size,
          SC.Name AS Center_Name,
          WSI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY WS.ID
            ORDER BY WSI.ID
          ) AS rn
        FROM Wedding_Suit WS
        LEFT JOIN Services_Centers SC
          ON WS.Center_ID = SC.ID
        LEFT JOIN Wedding_Suit_Images WSI
          ON WS.ID = WSI.Wedding_Suit_ID
        WHERE WS.Status = 1
      )
      SELECT *
      FROM RankedWeddingSuits
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Wedding Suits` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetWeddingSuits API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بدلات الزفاف",
      error: err.message,
    });
  }
}

async function GetFlowers(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedFlowers AS (
        SELECT
          F.ID,
          F.Name,
          F.Type,
          F.Color,
          F.Price,
          SC.Name AS Center_Name,
          FI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY F.ID
            ORDER BY FI.ID
          ) AS rn
        FROM Flowers F
        LEFT JOIN Services_Centers SC
          ON F.Center_ID = SC.ID
        LEFT JOIN Flowers_Images FI
          ON F.ID = FI.Flower_ID
        WHERE F.Status = 1
      )
      SELECT *
      FROM RankedFlowers
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Flowers` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetFlowers API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب الباقات",
      error: err.message,
    });
  }
}

async function GetHairModels(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedHairModels AS (
        SELECT
          H.ID,
          H.Name,
          H.Type,
          H.Price,
          SC.Name AS Center_Name,
          HI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY H.ID
            ORDER BY HI.ID
          ) AS rn
        FROM Hair_Models H
        LEFT JOIN Services_Centers SC
          ON H.Center_ID = SC.ID
        LEFT JOIN Hair_Models_Images HI
          ON H.ID = HI.Hair_Model_ID
        WHERE H.Status = 1
      )
      SELECT *
      FROM RankedHairModels
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Hair Models` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetHairModels API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب تسريحات الشعر",
      error: err.message,
    });
  }
}

module.exports = {
  AddLounge,
  UpdateLounge,
  InActiveLounge,
  SelectAllLounge,
  SelectAllLoungeToServiceAdmin,
  AddLoungeImage,
  UpdateLoungeImage,
  DeleteLoungeImage,
  ShowLoungeImage,
  ShowLounge360,

  Get3Lounges,
  Get3WeddingDresses,
  Get3WeddingSuits,
  Get3Flowers,
  Get3HairModels,
  GetLoungeById,
  GetServiceCenterById,
  GetLounge360ById,
  GetCarById,
  GetAccessoryById,
  GetShoeById,
  GetDressById,
  GetWeddingDressById,
  GetWeddingSuitById,
  GetFlowerById,
  GetHairModelById,

  GetLounges,
  GetWeddingDresses,
  GetWeddingSuits,
  GetFlowers,
  GetHairModels,
  GetServiceCenters,
  GetLogID1,
};
