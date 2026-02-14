const sql = require("mssql");
const { connectDB } = require("../DB");

let Log_ID;
async function GetLogID2(req, res){
  const {id}=req.params;
  Log_ID=id;
  res.json("Success")
}

//إضافة نوع مركز جديد
async function AddCenterType(req, res) {
  const { Name, Description } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Name", sql.VarChar, Name)
      .input("Description", sql.VarChar, Description)
      .input("Status", sql.Int, 1).query(`
                INSERT INTO Center_Type (Name, Description, Status)
                VALUES (@Name, @Description, @Status)
            `);

    res.send("تمت إضافة نوع المركز بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Center Type` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddCenterType API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء إضافة نوع المركز");
  }
}

//تعديل نوع مركز
async function UpdateCenterType(req, res) {
  const typeID = req.params.typeID;
  const { Name, Description, Status } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, typeID)
      .input("Name", sql.VarChar, Name)
      .input("Description", sql.VarChar, Description)
      .input("Status", sql.Int, Status).query(`
                UPDATE Center_Type
                SET Name = @Name,
                    Description = @Description,
                    Status = @Status
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("نوع المركز غير موجود");

    res.send("تم تعديل نوع المركز بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Center Type` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateCenterType API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء تعديل نوع المركز");
  }
}

//إلغاء تفعيل نوع مركز عوضاً عن حذفه
async function InActiveCenterType(req, res) {
  const typeID = req.params.typeID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, typeID).query(`
        UPDATE Center_Type
        SET Status = CASE 
                        WHEN Status = 1 THEN 0
                        ELSE 1
                     END
        WHERE ID = @ID;

        SELECT Status FROM Center_Type WHERE ID = @ID;
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).send("نوع المركز غير موجود");
    }

    const newStatus = result.recordset[0].Status;

    res.send(
      newStatus === 1
        ? "تم تفعيل نوع المركز بنجاح ✔"
        : "تم إلغاء تفعيل نوع المركز بنجاح ✔",
    );

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `In Active Center Type` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "InActiveCenterType API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء تغيير الحالة");
  }
}

//عرض جميع أنواع المراكز
async function SelectCenterType(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
            SELECT 
                ID,
                Name,
                Description,
                CASE 
                    WHEN Status = 1 THEN 'Active'
                    WHEN Status = 0 THEN 'InActive'
                END AS Status
            FROM Center_Type
        `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Center Type` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "SelectCenterType API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء جلب البيانات");
  }
}

//إضافة مركز جديد
async function AddServiceCenter(req, res) {
  const {
    Name,
    Address,
    Latetude,
    Longtude,
    Description,
    Mobile,
    Center_Type,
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
      .input("Mobile", sql.VarChar, Mobile)
      .input("Phone", sql.VarChar, "333")
      .input("Center_Type", sql.Int, Center_Type)
      .input("Admin_ID", sql.Int, Admin_ID)
      .input("Status", sql.Int, 1).query(`
                INSERT INTO Services_Centers
                (Name, Address, Latetude, Longtude, Description, Mobile, Phone, Center_Type, Admin_ID,Status)
                OUTPUT INSERTED.*
                VALUES
                (@Name, @Address, @Latetude, @Longtude, @Description, @Mobile, @Phone, @Center_Type, @Admin_ID,@Status)
            `);

    res.send(result.recordset[0]);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء إضافة المركز");
  }
}

//تعديل مركز
async function UpdateServiceCenter(req, res) {
  const centerID = req.params.centerID;
  const {
    Name,
    Address,
    Latetude,
    Longtude,
    Description,
    Mobile,
    Phone,
    Center_Type,
    Admin_ID,
  } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, centerID)
      .input("Name", sql.VarChar, Name)
      .input("Address", sql.VarChar, Address)
      .input("Latetude", sql.Float, Latetude)
      .input("Longtude", sql.Float, Longtude)
      .input("Description", sql.VarChar, Description)
      .input("Mobile", sql.VarChar, Mobile)
      .input("Phone", sql.VarChar, Phone)
      .input("Center_Type", sql.Int, Center_Type)
      .input("Admin_ID", sql.Int, Admin_ID).query(`
                UPDATE Services_Centers
                SET Name = @Name,
                    Address = @Address,
                    Latetude = @Latetude,
                    Longtude = @Longtude,
                    Description = @Description,
                    Mobile = @Mobile,
                    Phone = @Phone,
                    Center_Type = @Center_Type,
                    Admin_ID = @Admin_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("لم يتم العثور على هذا المركز");

    res.send("تم تعديل المركز بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء تعديل المركز");
  }
}

//إلغاء تفعيل مركز عوضاً عن حذفه
async function InactiveServiceCenter(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, centerID)
      .input("Status", sql.Int, 0).query(`
                UPDATE Services_Centers
                SET Status = @Status
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("لم يتم العثور على مركز بهذا الرقم");

    res.send("تم تغيير حالة المركز إلى InActive بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `In active Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "InactiveServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء تغيير حالة المركز");
  }
}

//  عرض جميع المراكز
async function SelectAllServiceCenter(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
            SELECT
                S.ID,
                S.Name,
                S.Address,
                S.Latetude,
                S.Longtude,
                S.Description,
                S.Mobile,
                S.Phone,
                S.Center_Type,
                A.First_Name AS Admin_Name,
                CASE 
                    WHEN S.Status = 1 THEN 'Active'
                    WHEN S.Status = 0 THEN 'InActive'
                END AS Status
            FROM Services_Centers S
            LEFT JOIN Users A ON S.Admin_ID = A.ID
            WHERE S.Status = 1
        `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select All Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "InactiveServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب المراكز");
  }
}

//  عرض جميع المراكز لمدير معين
async function SelectAllServiceCenterToServiceAdmin(req, res) {
  const adminID = req.params.adminID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("AdminID", sql.Int, adminID)
      .query(`
                SELECT
                    S.ID,
                    S.Name,
                    S.Address,
                    S.Latetude,
                    S.Longtude,
                    S.Description,
                    S.Mobile,
                    S.Phone,
                    S.Center_Type,
                    A.Name AS Admin_Name,
                    CASE 
                        WHEN S.Status = 1 THEN 'Active'
                        WHEN S.Status = 0 THEN 'InActive'
                    END AS Status
                FROM Service_Center S
                LEFT JOIN Admins A ON S.Admin_ID = A.ID
                WHERE S.Admin_ID = @AdminID AND S.Status = 1
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select All Service Center To Service Admin` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "SelectAllServiceCenterToServiceAdmin API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب المراكز الخاصة بالأدمن");
  }
}

//  إضافة صور جديدة
async function AddServiceCenterImage(req, res) {
  const { Src_Image, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Center_ID", sql.Int, Center_ID).query(`
                INSERT INTO Center_Images (Src_Image, Center_ID)
                VALUES (@Src_Image, @Center_ID)
            `);

    res.send("تمت إضافة الصورة بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Add Service Center Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddServiceCenterImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور
async function UpdateServiceCenterImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Center_Images
                SET Src_Image = @Src_Image,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("الصورة غير موجودة");

    res.send("تم تعديل الصورة بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Service Center Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateServiceCenterImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور
async function DeleteServiceCenterImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Center_Images
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("الصورة غير موجودة");

    res.send("تم حذف الصورة بنجاح ✔");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Service Center Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteServiceCenterImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء حذف الصورة");
  }
}

//  عرض صور
async function ShowServiceCenterImage(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
        SELECT Src_Image ,ID
        FROM Center_Images
        WHERE Center_ID = @CenterID AND Status = 1
      `);

    const images = result.recordset.flatMap((row) => {
      try {
        return { Path: JSON.parse(row.Src_Image), ID: row.ID };
      } catch (e) {
        return [];
      }
    });

    res.status(200).json(images);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Service Center Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowServiceCenterImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء جلب صور المركز");
  }
}

module.exports = {
  AddCenterType,
  UpdateCenterType,
  InActiveCenterType,
  SelectCenterType,
  AddServiceCenterImage,
  UpdateServiceCenterImage,
  DeleteServiceCenterImage,
  ShowServiceCenterImage,
  AddServiceCenter,
  UpdateServiceCenter,
  InactiveServiceCenter,
  SelectAllServiceCenter,
  SelectAllServiceCenterToServiceAdmin,
  GetLogID2,
};
