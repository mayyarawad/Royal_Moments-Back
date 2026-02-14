const sql = require("mssql");
const { connectDB } = require("../DB");

let Log_ID;
async function GetLogID(req, res){
  const {id}=req.params;
  Log_ID=id;
  res.json("Success")
}

// إضافة سيارة جديدة
async function AddCar(req, res) {
  const { Name, Number, Color, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    // إدراج السيارة وإرجاع الـ ID المضاف
    const result = await pool
      .request()
      .input("Name", sql.VarChar, Name)
      .input("Number", sql.VarChar, Number)
      .input("Color", sql.VarChar, Color)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
        INSERT INTO Cars (Name, Number, Color, Price, Center_ID)
        OUTPUT INSERTED.ID, INSERTED.Name, INSERTED.Number, INSERTED.Color, INSERTED.Price, INSERTED.Center_ID
        VALUES (@Name, @Number, @Color, @Price, @Center_ID)
      `);

    // النتيجة ستكون موجودة في result.recordset[0]
    const addedCar = result.recordset[0];

    res.json({
      message: "✔ تم إضافة السيارة بنجاح",
      car: addedCar, // ترجع السيارة المضافة كاملة
    });

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Insert Cars` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddCar API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة السيارة");
  }
}

// تعديل سيارة
async function UpdateCar(req, res) {
  const carID = req.params.carID;
  const { Name, Number, Color, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, carID)
      .input("Name", sql.VarChar, Name)
      .input("Number", sql.VarChar, Number)
      .input("Color", sql.VarChar, Color)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Cars
                SET Name = @Name,
                    Number = @Number,
                    Color = @Color,
                    Price = @Price,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ لم يتم العثور على السيارة");

    res.send("✔ تم تعديل السيارة بنجاح");

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Cars` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateCar API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل بيانات السيارة");
  }
}

// حذف سيارة
async function DeleteCar(req, res) {
  const carID = req.params.carID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, carID).query(`
        UPDATE Cars
        SET status = 0
        WHERE ID = @ID
      `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ السيارة غير موجودة");

    res.send("✔ تم تعطيل السيارة (status = 0)");

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Cars` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteCar API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تحديث حالة السيارة");
  }
}

// عرض جميع السيارات
async function ShowALLCar(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      SELECT 
        C.ID,
        C.Name,
        C.[Number],
        C.Color,
        C.Price,
        SC.Name AS Center_ID
      FROM Cars C
      LEFT JOIN Services_Centers SC ON C.Center_ID = SC.ID
      WHERE C.Status = 1
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select All Cars` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowALLCar API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب السيارات",
      error: err.message,
    });
  }
}

// عرض جميع السيارات الخاصة بمركز معين
async function ShowALLCarToServiceCenter(req, res) {
  const centerID = req.params.centerID;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
                SELECT 
                    C.ID,
                    C.Name,
                    C.Number,
                    C.Color,
                    C.Price,

                    SC.Name AS Center_Name,
                FROM Cars C
                INNER JOIN Service_Center SC ON C.Center_ID = SC.ID
                WHERE  C.Center_ID = @CenterID
            `);

    res.json(result.recordset);

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show ALL Car To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowALLCarToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب سيارات الأدمن");
  }
}

//  إضافة صور سيارة جديدة
async function AddCarImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Car', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة السيارة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Car Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddCarImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور سيارات
async function UpdateCarImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Car',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Car Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateCarImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور سيارات
async function DeleteCarImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                UPDATE Cars_Images
                SET Status = 0
                WHERE ID = @ID;
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة السيارة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Car Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteCarImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور سيارات
async function ShowCarImage(req, res) {
  const carID = req.params.carID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("Car_ID", sql.Int, carID).query(`
        SELECT Src_Image ,ID
        FROM Cars_Images
        WHERE Car_ID = @Car_ID AND Status = 1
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
      .input("Message", sql.Text, `Select Car Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowCarImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("🔥 IMAGE SQL ERROR:", err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور السيارة");
  }
}

//إضافة باقة ورود جديدة
async function AddFlower(req, res) {
  const { Name, Type, Color, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Name", sql.VarChar(100), Name)
      .input("Type", sql.VarChar(50), Type)
      .input("Color", sql.VarChar(50), Color)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
        INSERT INTO Flowers (Name, Type, Color, Price, Center_ID)
        OUTPUT INSERTED.*
        VALUES (@Name, @Type, @Color, @Price, @Center_ID)
      `);

    res.status(201).json({
      message: "✔ تم إضافة الباقة بنجاح",
      flower: result.recordset[0],
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Add Flowers` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddFlowers API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("AddFlower Error:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء إضافة الباقة",
    });
  }
}

//تعديل باقة ورود
async function UpdateFlower(req, res) {
  const flowerID = req.params.flowerID;
  const { Name, Type, Color, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, flowerID)
      .input("Name", sql.VarChar, Name)
      .input("Type", sql.VarChar, Type)
      .input("Color", sql.VarChar, Color)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Flowers
                SET Name = @Name,
                    Type = @Type,
                    Color = @Color,
                    Price = @Price,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الباقة غير موجودة");

    res.send("✔ تم تعديل الباقة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Flowers` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateFlower API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الباقة");
  }
}

//حذف باقي ورود
async function DeleteFlower(req, res) {
  const { flowerID } = req.params;
  console.log(flowerID);

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, flowerID).query(`
        UPDATE Flowers
        SET Status = 0
        WHERE ID = @ID AND Status = 1
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        message: "❌ الباقة غير موجودة أو محذوفة مسبقًا",
      });
    }

    res.json({
      message: "✔ تم حذف الباقة بنجاح",
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Flowers` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteFlowers API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("DeleteFlower Error:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء حذف الباقة",
    });
  }
}

// عرض جميع الباقات
async function ShowAllFlower(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      SELECT 
          F.ID,
          F.Name,
          F.Type,
          F.Color,
          F.Price,
          SC.Name AS Center_ID
      FROM Flowers F
      LEFT JOIN Services_Centers SC ON F.Center_ID = SC.ID
      WHERE F.Status = 1
    `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show All Flowers` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowAllFlower API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب الباقات");
  }
}

// عرض جميع الباقات الخاصة بمركز معين
async function ShowAllFlowerToServiceCenter(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
                SELECT 
                    F.ID,
                    F.Name,
                    F.Type,
                    F.Color,
                    F.Price,

                    SC.Name AS Center_Name,

                FROM Flowers F
                INNER JOIN Service_Center SC ON F.Center_ID = SC.ID
                WHERE  C.Center_ID = @CenterID

            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show All Flower To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowAllFlowerToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب باقات الأدمن");
  }
}

//  إضافة صور باقة جديدة
async function AddFlowerImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Flower', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة باقة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Add Flower Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddFlowerImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور باقة
async function UpdateFlowerImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Flower',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Flower Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateFlowerImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور باقة
async function DeleteFlowerImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Service_Images
                WHERE ID = @ID AND Service_Type = 'Flower'
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة الباقة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Flower Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteFlowerImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور الباقات
async function ShowFlowerImage(req, res) {
  const flowerID = req.params.flowerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("Flower_ID", sql.Int, flowerID)
      .query(`
        SELECT Src_Image ,ID
        FROM Flowers_Images
        WHERE Flower_ID = @Flower_ID AND Status = 1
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
      .input("Message", sql.Text, `Select Flower Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowFlowerImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور الباقة");
  }
}

// إضافة تسريحة شعر جديدة
async function AddHairModels(req, res) {
  const { Name, Type, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Name", sql.VarChar, Name)
      .input("Type", sql.VarChar, Type)
      .input("Price", sql.Int, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                INSERT INTO Hair_Models (Name ,Type, Price, Center_ID)
                OUTPUT INSERTED.*
                VALUES (@Name, @Type, @Price, @Center_ID)
            `);

    const addHair = result.recordset[0];

    res.send({
      message: "✔ تم إضافة التسريحة بنجاح",
      hair: addHair,
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Add Hair Model` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddHairModel API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة التسريحة");
  }
}

// تعديل تسريحة شعر
async function UpdateHairModels(req, res) {
  const hairID = req.params.hairID;
  const { Name, Type, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, hairID)
      .input("Name", sql.VarChar, Name)
      .input("Type", sql.VarChar, Type)
      .input("Price", sql.Int, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Hair_Models
                SET 
                    Name = @Name,
                    Type = @Type,
                    Price = @Price,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ لم يتم العثور على التسريحة");

    res.send("✔ تم تعديل التسريحة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Hair Model` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateHairModel API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل التسريحة");
  }
}

//حذف تسريحة شعر
async function DeleteHairModels(req, res) {
  const hairID = req.params.hairID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, hairID).query(`
                UPDATE Hair_Models
                SET Status = 0
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ لم يتم العثور على التسريحة");

    res.send("✔ تم حذف التسريحة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Hair Model` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteHairModel API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف التسريحة");
  }
}

// عرض جميع تسريحات الشعر
async function ShowHairModels(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
            SELECT 
                H.ID,
                H.Name,
                H.Type,
                H.Price,
                SC.Name AS Center_ID
            FROM Hair_Models H
            LEFT JOIN Services_Centers SC ON H.Center_ID = SC.ID
            WHERE H.Status = 1
        `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Hair Model` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowHairModel API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب تسريحات الشعر");
  }
}

//عرض جميع تسريحات الشهر بمركز معين
async function ShowHairModelsToServiceCenter(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
                SELECT 
                    H.ID,
                    H.Type,
                    H.Price,
                    SC.Name AS Center_Name
                FROM Hair_Models H
                INNER JOIN Service_Center SC ON H.Center_ID = SC.ID
                WHERE  C.Center_ID = @CenterID
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Hair Models To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowHairModelsToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب تسريحات الأدمن");
  }
}

//  إضافة صور تسريحة شعر جديدة
async function AddHairModelsImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Hair Model', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة التسريحة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Insert Hair Models Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddHairModelsImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور تسريحة
async function UpdateHairModelsImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Hair Model',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Hair Models Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateHairModelsImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور تسريحة
async function DeleteHairModelsImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Service_Images
                WHERE ID = @ID AND Service_Type = 'Hair Model'
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة التسريحة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Hair Models Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteHairModelsImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور التسريحات
async function ShowHairModelsImage(req, res) {
  const hairModelID = req.params.hairModelID;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("HairModelID", sql.Int, hairModelID).query(`
        SELECT Src_Image ,ID
        FROM Hair_Models_Images
        WHERE Hair_Model_ID = @HairModelID AND Status = 1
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
      .input("Message", sql.Text, `Select Hair Models Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowHairModelsImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور التسريحة");
  }
}

//إضافة حذاء جديد
async function AddShoes(req, res) {
  const { Type, Color, Size, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Type", sql.VarChar, Type)
      .input("Color", sql.VarChar, Color)
      .input("Size", sql.Int, Size)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                INSERT INTO Shoes (Type, Color, Size, Price, Center_ID)
                 OUTPUT INSERTED.*
                VALUES (@Type, @Color, @Size, @Price, @Center_ID)
            `);

    const addedShoes = result.recordset[0];

    res.send({
      message: "✔ تم إضافة الحذاء بنجاح",
      shoes: addedShoes,
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Shoes` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddShoes API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الحذاء");
  }
}

//تعديل حذاء
async function UpdateShoes(req, res) {
  const shoeID = req.params.shoeID;
  const { Type, Color, Size, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, shoeID)
      .input("Type", sql.VarChar, Type)
      .input("Color", sql.VarChar, Color)
      .input("Size", sql.Int, Size)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Shoes
                SET 
                    Type = @Type,
                    Color = @Color,
                    Size = @Size,
                    Price = @Price,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ لم يتم العثور على الحذاء");

    res.send("✔ تم تعديل بيانات الحذاء بنجاح");
    
    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Shoes` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateShoes API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الحذاء");
  }
}

//حذف حذاء
async function DeleteShoes(req, res) {
  const shoeID = req.params.shoeID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, shoeID).query(`
                DELETE FROM Shoes
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ لم يتم العثور على هذا الحذاء");

    res.send("✔ تم حذف الحذاء بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Shoes` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteShoes API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الحذاء");
  }
}

//عرض الأحذية
async function ShowAllShoes(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
                SELECT 
                    S.ID,
                    S.Type,
                    S.Color,
                    S.Size,
                    S.Price,
                    SC.Name AS Center_ID
                FROM Shoes S
                LEFT JOIN Services_Centers SC ON S.Center_ID = SC.ID
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Shoes` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowAllShoes API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);


  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب بيانات الأحذية");
  }
}

//عرض الأحذية لمركز معين
async function ShowAllShoesToServiceCenter(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
                SELECT 
                    S.ID,
                    S.Type,
                    S.Color,
                    S.Size,
                    S.Price,
                    SC.Name AS Center_Name
                FROM Shoes S
                INNER JOIN Service_Center SC ON S.Center_ID = SC.ID
                WHERE  SC.Center_ID = @CenterID
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show All Shoes To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowAllShoesToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب الأحذية الخاصة بالأدمن");
  }
}

//  إضافة صور حذاء جديدة
async function AddShoesImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Shoes', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة الحذاء بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Shoes Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddShoesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور حذاء
async function UpdateShoesImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Shoes',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Shoes Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateShoesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور حذاء
async function DeleteShoesImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Service_Images
                WHERE ID = @ID AND Service_Type = 'Shoes'
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة الحذاء بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Shoes Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteShoesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور الحذاء
async function ShowShoesImage(req, res) {
  const ShoesID = req.params.ShoesID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ShoesID", sql.Int, ShoesID)
      .query(`
        SELECT Src_Image ,ID
        FROM Shoes_Images
        WHERE Shoes_ID = @ShoesID AND Status = 1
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
      .input("Message", sql.Text, `Select Shoes Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowShoesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور الحذاء");
  }
}

//إضافة إكسسوار جديد
async function AddAccessories(req, res) {
  const { Type, Pieces, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Type", sql.VarChar, Type)
      .input("Pieces", sql.VarChar, Pieces)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                INSERT INTO Accessories (Type, Pieces, Price, Center_ID)
                OUTPUT INSERTED.*
                VALUES (@Type, @Pieces, @Price, @Center_ID)
            `);

    const addedAccessories = result.recordset[0];

    res.send({
      message: "✔ تمت إضافة الإكسسوار بنجاح",
      accessories: addedAccessories,
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Accessories` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddAccessories API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الإكسسوار");
  }
}

//تعديل اكسسوار
async function UpdateAccessories(req, res) {
  const accessoryID = req.params.accessoryID;
  const { Type, Pieces, Price, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, accessoryID)
      .input("Type", sql.VarChar, Type)
      .input("Pieces", sql.VarChar, Pieces)
      .input("Price", sql.Money, Price)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Accessories
                SET Type = @Type,
                    Pieces = @Pieces,
                    Price = @Price,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الإكسسوار غير موجود");

    res.send("✔ تم تعديل الإكسسوار بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Accessories` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateAccessories API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);


  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الإكسسوار");
  }
}

//حذف اكسسوار
async function DeleteAccessories(req, res) {
  const accessoryID = req.params.accessoryID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, accessoryID)
      .query(`
                UPDATE Accessories
                SET Status = 0
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الإكسسوار غير موجود");

    res.send("✔ تم حذف الإكسسوار");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Accessories` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteAccessories API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الإكسسوار");
  }
}

//عرض جميع الاكسسوارات
async function ShowAccessories(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
                SELECT 
                    A.ID,
                    A.Type,
                    A.Pieces,
                    A.Price,
                    SC.Name AS Center_ID
                FROM Accessories A
                LEFT JOIN Services_Centers SC ON A.Center_ID = SC.ID
                WHERE A.Status = 1
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Accessories` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowAccessories API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب الإكسسوارات");
  }
}

//عرض جميع الاكسسوارات لمركز معين
async function ShowAccessoriesToServiceCenter(req, res) {
  const CenterID = req.params.CenterID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, CenterID)
      .query(`
                SELECT 
                    A.ID,
                    A.Type,
                    A.Pieces,
                    A.Price,
                    SC.Name AS Center_Name
                FROM Accessories A
                INNER JOIN Service_Center SC ON A.Center_ID = SC.ID
                WHERE SC.Center_ID = @CenterID
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Accessories To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowAccessoriesToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب الإكسسوارات الخاصة بمركز");
  }
}

//  إضافة صور اكسسوار جديدة
async function AddAccessoriesImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Accessories', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة الاكسسوار بنجاح");

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Accessories Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddAccessoriesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور الاكسسوار
async function UpdateAccessoriesImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Accessories',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Accessories Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateAccessoriesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور الاكسسوار
async function DeleteAccessoriesImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Service_Images
                WHERE ID = @ID AND Service_Type = 'Accessories'
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة الاكسسوار بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Accessories Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteAccessoriesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور الاكسسوار
async function ShowAccessoriesImage(req, res) {
  const AccessoriesID = req.params.AccessoriesID;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("AccessoriesID", sql.Int, AccessoriesID).query(`
        SELECT Src_Image ,ID
        FROM Accessories_Images
        WHERE Accessory_ID = @AccessoriesID AND Status = 1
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
      .input("Message", sql.Text, `Select Accessories Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowAccessoriesImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور الاكسسوار");
  }
}

//إضافة فستان
async function AddDress(req, res) {
  const {
    Fabric_Type,
    Size,
    Rent,
    Buy,
    Rent_Price,
    Buy_Price,
    Color,
    Length,
    Center_ID,
  } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Fabric_Type", sql.VarChar, Fabric_Type)
      .input("Size", sql.Int, Size)
      .input("Rent", sql.Bit, Rent)
      .input("Buy", sql.Bit, Buy)
      .input("Rent_Price", sql.Money, Rent_Price)
      .input("Buy_Price", sql.Money, Buy_Price)
      .input("Color", sql.VarChar, Color)
      .input("Length", sql.Int, Length)
      .input("Center_ID", sql.Int, Center_ID).query(`
                INSERT INTO Dress (
                    Fabric_Type, Size, Rent, Buy, Rent_Price,
                    Buy_Price, Color, Length, Center_ID
                ) 
                OUTPUT INSERTED.*    
                VALUES (
                    @Fabric_Type, @Size, @Rent, @Buy, @Rent_Price,
                    @Buy_Price, @Color, @Length, @Center_ID
                )
            `);

    const addDress = result.recordset[0];

    res.send({
      message: "✔ تم إضافة الفستان بنجاح",
      dress: addDress,
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الفستان");
  }
}

// تعديل فستان
async function UpdateDress(req, res) {
  const dressID = req.params.dressID;

  const {
    Fabric_Type,
    Size,
    Rent,
    Buy,
    Rent_Price,
    Buy_Price,
    Color,
    Length,
    Center_ID,
  } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, dressID)
      .input("Fabric_Type", sql.VarChar, Fabric_Type)
      .input("Size", sql.Int, Size)
      .input("Rent", sql.Bit, Rent)
      .input("Buy", sql.Bit, Buy)
      .input("Rent_Price", sql.Money, Rent_Price)
      .input("Buy_Price", sql.Money, Buy_Price)
      .input("Color", sql.VarChar, Color)
      .input("Length", sql.Int, Length)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Dress
                SET Fabric_Type = @Fabric_Type,
                    Size = @Size,
                    Rent = @Rent,
                    Buy = @Buy,
                    Rent_Price = @Rent_Price,
                    Buy_Price = @Buy_Price,
                    Color = @Color,
                    Length = @Length,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الفستان غير موجود");

    res.send("✔ تم تعديل الفستان بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الفستان");
  }
}

//حذف فستان
async function DeleteDress(req, res) {
  const dressID = req.params.dressID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, dressID).query(`
                UPDATE Dress 
                SET Status = 0 
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الفستان غير موجود");

    res.send("✔ تم حذف الفستان");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الفستان");
  }
}

//عرض جميع الفساتين
async function ShowDress(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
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
                SC.Name AS Center_Name
            FROM Dress D
            LEFT JOIN Services_Centers SC ON D.Center_ID = SC.ID
            WHERE D.Status = 1
        `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب الفساتين");
  }
}

//عرض جميع الفساتين لمركز معين
async function ShowDressToServiceCenter(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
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
                    SC.Name AS Center_Name
                FROM Dress D
                INNER JOIN Service_Center SC ON D.Center_ID = SC.ID
                WHERE D.Center_ID = @CenterID
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Dress To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowDressToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب فساتين المتجر");
  }
}

//  إضافة صور فستان جديدة
async function AddDressImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Dress', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة فستان بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "Add Dress Image API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور فستان
async function UpdateDressImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Dress',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "Update Dress Image API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور فستان
async function DeleteDressImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Service_Images
                WHERE ID = @ID AND Service_Type = 'Dress'
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة فستان بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "Delete Dress Image API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور فستان
async function ShowDressImage(req, res) {
  const DressID = req.params.DressID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("DressID", sql.Int, DressID)
      .query(`
        SELECT Src_Image ,ID
        FROM Dress_Images
        WHERE Dress_ID = @DressID AND Status = 1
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
      .input("Message", sql.Text, `Select Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowDressImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور الفستان");
  }
}

//إضافة فستان زفاف
async function AddWeddingDress(req, res) {
  const {
    Fabric_Type,
    Size,
    Type,
    Rent,
    Buy,
    Rent_Price,
    Buy_Price,
    Bridal_Veil_Length,
    Bridal_Veil_Fabric_Type,
    Center_ID,
  } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Fabric_Type", sql.VarChar, Fabric_Type)
      .input("Size", sql.Int, Size)
      .input("Type", sql.VarChar, Type)
      .input("Rent", sql.Bit, Rent)
      .input("Buy", sql.Bit, Buy)
      .input("Rent_Price", sql.Money, Rent_Price)
      .input("Buy_Price", sql.Money, Buy_Price)
      .input("Bridal_Veil_Length", sql.Int, Bridal_Veil_Length)
      .input("Bridal_Veil_Fabric_Type", sql.VarChar, Bridal_Veil_Fabric_Type)
      .input("Center_ID", sql.Int, Center_ID).query(`
      INSERT INTO Wedding_Dress (
          Fabric_Type, Size, Type, Rent, Buy,
          Rent_Price, Buy_Price,
          Bridal_Veil_Length, Bridal_Veil_Fabric_Type,
          Center_ID
      )
      OUTPUT INSERTED.ID
      VALUES (
          @Fabric_Type, @Size, @Type, @Rent, @Buy,
          @Rent_Price, @Buy_Price,
          @Bridal_Veil_Length, @Bridal_Veil_Fabric_Type,
          @Center_ID
      )
  `);

    res.send({ ID: result.recordset[0].ID });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Wedding Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddWeddingDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة فستان الزفاف");
  }
}

//تعديل فستان زفاف
async function UpdateWeddingDress(req, res) {
  const dressID = req.params.dressID;

  const {
    Fabric_Type,
    Size,
    Type,
    Rent,
    Buy,
    Rent_Price,
    Buy_Price,
    Bridal_Veil_Length,
    Bridal_Veil_Fabric_Type,
    Center_ID,
  } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, dressID)
      .input("Fabric_Type", sql.VarChar, Fabric_Type)
      .input("Size", sql.Int, Size)
      .input("Type", sql.VarChar, Type)
      .input("Rent", sql.Bit, Rent ? 1 : 0)
      .input("Buy", sql.Bit, Buy ? 1 : 0)
      .input("Rent_Price", sql.Money, Rent_Price)
      .input("Buy_Price", sql.Money, Buy_Price)
      .input("Bridal_Veil_Length", sql.Int, Bridal_Veil_Length)
      .input("Bridal_Veil_Fabric_Type", sql.VarChar, Bridal_Veil_Fabric_Type)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Wedding_Dress
                SET 
                    Fabric_Type = @Fabric_Type,
                    Size = @Size,
                    Type = @Type,
                    Rent = @Rent,
                    Buy = @Buy,
                    Rent_Price = @Rent_Price,
                    Buy_Price = @Buy_Price,
                    Bridal_Veil_Length = @Bridal_Veil_Length,
                    Bridal_Veil_Fabric_Type = @Bridal_Veil_Fabric_Type,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ فستان الزفاف غير موجود");

    res.send("✔ تم تعديل فستان الزفاف بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Wedding Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateWeddingDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل فستان الزفاف");
  }
}

//حذف فستان زفاف
async function DeleteWeddingDress(req, res) {
  const dressID = req.params.dressID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, dressID)
      .query(`UPDATE Wedding_Dress
              SET Status = 0
              WHERE ID = @ID`);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ فستان الزفاف غير موجود");

    res.send("✔ تم حذف فستان الزفاف");

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Wedding Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteWeddingDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف فستان الزفاف");
  }
}

//عرض جميع فساتين الزفاف
async function ShowWeddingDress(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      SELECT 
          W.ID,
          W.Fabric_Type,
          W.Size,
          W.Type,
          W.Rent,
          W.Buy,
          W.Rent_Price,
          W.Buy_Price,
          W.Bridal_Veil_Length,
          W.Bridal_Veil_Fabric_Type,
          W.Center_ID,
          SC.Name AS Center_Name
      FROM Wedding_Dress W
      LEFT JOIN Services_Centers SC ON W.Center_ID = SC.ID
      WHERE W.Status = 1
    `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "select")
      .input("Message", sql.Text, `select Wedding Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowWeddingDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب فساتين الزفاف");
  }
}

//عرض جميع فساتين الزفاف لمركز معين
async function ShowWeddingDressToServiceCenter(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
                SELECT 
                    W.ID,
                    W.Fabric_Type,
                    W.Size,
                    W.Type,
                    W.Rent,
                    W.Buy,
                    W.Rent_Price,
                    W.Buy_Price,
                    W.Bridal_Veil_Length,
                    W.Bridal_Veil_Fabric_Type,
                    SC.Name AS Center_Name
                FROM Wedding_Dress W
                INNER JOIN Service_Center SC ON W.Center_ID = SC.ID
                WHERE W.Center_ID = @CenterID
            `);

    res.json(result.recordset);

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "select")
      .input("Message", sql.Text, `Show Wedding Dress To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowWeddingDressToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب فساتين الزفاف الخاصة بالمتجر");
  }
}

//  إضافة صور فستان زفاف جديدة
async function AddWeddingDressImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Wedding Dress', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة فستان زفاف بنجاح");

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Insert Wedding Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddWeddingDressImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور فستان زفاف
async function UpdateWeddingDressImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Wedding Dress',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Wedding Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateWeddingDressImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور فستان زفاف
async function DeleteWeddingDressImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Service_Images
                WHERE ID = @ID AND Service_Type = 'Wedding Dress'
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة فستان بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Wedding Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteWeddingDressImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور فستان زفاف
async function ShowWeddingDressImage(req, res) {
  const DressID = req.params.DressID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("DressID", sql.Int, DressID)
      .query(`
        SELECT Src_Image ,ID
        FROM Wedding_Dress_Images
        WHERE Wedding_Dress_ID = @DressID AND Status = 1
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
      .input("Message", sql.Text, `Select Wedding Dress Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowWeddingDressImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور الفستان");
  }
}

//إضافة بدلة جديدة
async function AddWeddingSuit(req, res) {
  const { Fabric_Type, Type, Color, Price, Size, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Fabric_Type", sql.VarChar, Fabric_Type)
      .input("Type", sql.VarChar, Type)
      .input("Color", sql.VarChar, Color)
      .input("Price", sql.Money, Price)
      .input("Size", sql.Int, Size)
      .input("Center_ID", sql.Int, Center_ID).query(`
                INSERT INTO Wedding_Suit (
                    Fabric_Type, Type, Color, Price, Size, Center_ID
                )
                OUTPUT INSERTED.*
                VALUES (
                    @Fabric_Type, @Type, @Color, @Price, @Size, @Center_ID
                )
            `);

    const addedSuit = result.recordset[0];

    res.send({
      message: "✔ تم إضافة بدلة الزفاف بنجاح",
      suit: addedSuit,
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Wedding Suit` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddWeddingSuit API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);


  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة بدلة الزفاف");
  }
}

//تعديل بدلة الزفاف
async function UpdateWeddingSuit(req, res) {
  const suitID = req.params.suitID;

  const { Fabric_Type, Type, Color, Price, Size, Center_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, suitID)
      .input("Fabric_Type", sql.VarChar, Fabric_Type)
      .input("Type", sql.VarChar, Type)
      .input("Color", sql.VarChar, Color)
      .input("Price", sql.Money, Price)
      .input("Size", sql.Int, Size)
      .input("Center_ID", sql.Int, Center_ID).query(`
                UPDATE Wedding_Suit
                SET 
                    Fabric_Type = @Fabric_Type,
                    Type = @Type,
                    Color = @Color,
                    Price = @Price,
                    Size = @Size,
                    Center_ID = @Center_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ البدلة غير موجودة");

    res.send("✔ تم تعديل بدلة الزفاف بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Wedding Suit` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddWeddingSuit API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل بدلة الزفاف");
  }
}

//حذف بدلة الزفاف
async function DeleteWeddingSuit(req, res) {
  const suitID = req.params.suitID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, suitID).query(`
                UPDATE Wedding_Suit
                SET Status = 0
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ البدلة غير موجودة");

    res.send("✔ تم حذف بدلة الزفاف");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Wedding Suit` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteWeddingSuit API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف بدلة الزفاف");
  }
}

//عرض جميع بدلات الزفاف
async function ShowWeddingSuit(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
            SELECT
                WS.ID,
                WS.Fabric_Type,
                WS.Type,
                WS.Color,
                WS.Price,
                WS.Size,
                SC.Name AS Center_ID
            FROM Wedding_Suit WS
            LEFT JOIN Services_Centers SC ON WS.Center_ID = SC.ID
            WHERE WS.Status = 1
        `);

    res.json(result.recordset);

     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Wedding Suit` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowWeddingSuit API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);


  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب بدلات الزفاف");
  }
}

//عرض جميع بدلات الزفاف لمركز معين
async function ShowWeddingSuitToServiceCenter(req, res) {
  const centerID = req.params.centerID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("CenterID", sql.Int, centerID)
      .query(`
                SELECT
                    WS.ID,
                    WS.Fabric_Type,
                    WS.Type,
                    WS.Color,
                    WS.Price,
                    WS.Size,
                    SC.Name AS Center_Name
                FROM Wedding_Suit WS
                INNER JOIN Service_Center SC ON WS.Center_ID = SC.ID
                WHERE WS.Center_ID = @CenterID
            `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Show Wedding Suit To Service Center` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowWeddingSuitToServiceCenter API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء جلب بدلات الزفاف الخاصة بالمتجر");
  }
}

//  إضافة صور بدلة زفاف جديدة
async function AddWeddingSuitImage(req, res) {
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                INSERT INTO Service_Images (Src_Image, Service_Type, Service_ID)
                VALUES (@Src_Image, 'Wedding Suit', @Service_ID)
            `);

    res.send("✔ تم إضافة صورة بدلة زفاف بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Add")
      .input("Message", sql.Text, `Add Wedding Suit Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "AddWeddingSuitImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء إضافة الصورة");
  }
}

//  تعديل صور بدلة زفاف
async function UpdateWeddingSuitImage(req, res) {
  const imageID = req.params.imageID;
  const { Src_Image, Service_ID } = req.body;

  try {
    const pool = await connectDB();

    const result = await pool
      .request()
      .input("ID", sql.Int, imageID)
      .input("Src_Image", sql.VarChar, Src_Image)
      .input("Service_ID", sql.Int, Service_ID).query(`
                UPDATE Service_Images
                SET 
                    Src_Image = @Src_Image,
                    Service_Type = 'Wedding Suit',
                    Service_ID = @Service_ID
                WHERE ID = @ID
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم تعديل الصورة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Wedding Suit Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "UpdateWeddingSuitImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء تعديل الصورة");
  }
}

//  حذف صور بدلة زفاف
async function DeleteWeddingSuitImage(req, res) {
  const imageID = req.params.imageID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("ID", sql.Int, imageID).query(`
                DELETE FROM Service_Images
                WHERE ID = @ID AND Service_Type = 'Wedding Suit'
            `);

    if (result.rowsAffected[0] === 0)
      return res.status(404).send("❌ الصورة غير موجودة");

    res.send("✔ تم حذف صورة البدلة بنجاح");

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete Wedding Suit Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "DeleteWeddingSuitImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
    
  } catch (err) {
    console.error(err);
    res.status(500).send("❌ خطأ أثناء حذف الصورة");
  }
}

//  عرض صور بدلة زفاف
async function ShowWeddingSuitImage(req, res) {
  const SuitID = req.params.SuitID;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("SuitID", sql.Int, SuitID).query(`
        SELECT Src_Image ,ID
        FROM Wedding_Suit_Images
        WHERE Wedding_Suit_ID = @SuitID AND Status = 1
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
      .input("Message", sql.Text, `Select Wedding Suit Image` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "ShowWeddingSuitImage API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("❌ حدث خطأ أثناء جلب صور البدلة");
  }
}

// Home Page Controllers - Car, Flower, Hair Models, Shoes, Accessories, Dress, Wedding Dress, Wedding Suit

async function Get3Cars(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedCars AS (
        SELECT
          C.ID,
          C.Name,
          C.[Number],
          C.Color,
          C.Price,
          SC.Name AS Center_Name,
          CI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY C.ID
            ORDER BY CI.ID
          ) AS rn
        FROM Cars C
        LEFT JOIN Services_Centers SC 
          ON C.Center_ID = SC.ID
        LEFT JOIN Cars_Images CI 
          ON C.ID = CI.Car_ID
        WHERE C.Status = 1
      )
      SELECT *
      FROM RankedCars
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب السيارات",
      error: err.message,
    });
  }
}

async function Get3Accessories(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedAccessories AS (
        SELECT
          A.ID,
          A.Type,
          A.Pieces,
          A.Price,
          SC.Name AS Center_Name,
          AI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY A.ID
            ORDER BY AI.ID
          ) AS rn
        FROM Accessories A
        LEFT JOIN Services_Centers SC
          ON A.Center_ID = SC.ID
        LEFT JOIN Accessories_Images AI
          ON A.ID = AI.Accessory_ID
        WHERE A.Status = 1
      )
      SELECT *
      FROM RankedAccessories
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب الإكسسوارات",
      error: err.message,
    });
  }
}

async function Get3Shoes(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedShoes AS (
        SELECT
          S.ID,
          S.Type,
          S.Color,
          S.Size,
          S.Price,
          SC.Name AS Center_Name,
          SI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY S.ID
            ORDER BY SI.ID
          ) AS rn
        FROM Shoes S
        LEFT JOIN Services_Centers SC
          ON S.Center_ID = SC.ID
        LEFT JOIN Shoes_Images SI
          ON S.ID = SI.Shoes_ID
        WHERE S.Status = 1
      )
      SELECT *
      FROM RankedShoes
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بيانات الأحذية",
      error: err.message,
    });
  }
}

async function Get3Dresses(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedDresses AS (
        SELECT
          D.ID,
          D.Fabric_Type,
          D.Size,
          CASE WHEN D.Rent = 1 THEN 'Yes' ELSE 'No' END AS Rent,
          CASE WHEN D.Buy = 1 THEN 'Yes' ELSE 'No' END AS Buy,
          D.Rent_Price,
          D.Buy_Price,
          D.Color,
          D.Length,
          SC.Name AS Center_Name,
          DI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY D.ID
            ORDER BY DI.ID
          ) AS rn
        FROM Dress D
        LEFT JOIN Services_Centers SC
          ON D.Center_ID = SC.ID
        LEFT JOIN Dress_Images DI
          ON D.ID = DI.Dress_ID
        WHERE D.Status = 1
      )
      SELECT *
      FROM RankedDresses
      WHERE rn = 1
      ORDER BY Rent_Price ASC
    `);

    res.status(200).json(result.recordset.slice(0, 3));
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بيانات الفساتين",
      error: err.message,
    });
  }
}

// Full page controllers

async function GetCars(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedCars AS (
        SELECT
          C.ID,
          C.Name,
          C.[Number],
          C.Color,
          C.Price,
          SC.Name AS Center_Name,
          CI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY C.ID
            ORDER BY CI.ID
          ) AS rn
        FROM Cars C
        LEFT JOIN Services_Centers SC 
          ON C.Center_ID = SC.ID
        LEFT JOIN Cars_Images CI 
          ON C.ID = CI.Car_ID
        WHERE C.Status = 1
      )
      SELECT *
      FROM RankedCars
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Cars` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetCars API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب السيارات",
      error: err.message,
    });
  }
}

async function GetAccessories(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedAccessories AS (
        SELECT
          A.ID,
          A.Type,
          A.Pieces,
          A.Price,
          SC.Name AS Center_Name,
          AI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY A.ID
            ORDER BY AI.ID
          ) AS rn
        FROM Accessories A
        LEFT JOIN Services_Centers SC
          ON A.Center_ID = SC.ID
        LEFT JOIN Accessories_Images AI
          ON A.ID = AI.Accessory_ID
        WHERE A.Status = 1
      )
      SELECT *
      FROM RankedAccessories
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Accessories` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetAccessories API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب الإكسسوارات",
      error: err.message,
    });
  }
}

async function GetShoes(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedShoes AS (
        SELECT
          S.ID,
          S.Type,
          S.Color,
          S.Size,
          S.Price,
          SC.Name AS Center_Name,
          SI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY S.ID
            ORDER BY SI.ID
          ) AS rn
        FROM Shoes S
        LEFT JOIN Services_Centers SC
          ON S.Center_ID = SC.ID
        LEFT JOIN Shoes_Images SI
          ON S.ID = SI.Shoes_ID
        WHERE S.Status = 1
      )
      SELECT *
      FROM RankedShoes
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Shoes` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetShoes API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بيانات الأحذية",
      error: err.message,
    });
  }
}

async function GetDresses(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      WITH RankedDresses AS (
        SELECT
          D.ID,
          D.Fabric_Type,
          D.Size,
          CASE WHEN D.Rent = 1 THEN 'Yes' ELSE 'No' END AS Rent,
          CASE WHEN D.Buy = 1 THEN 'Yes' ELSE 'No' END AS Buy,
          D.Rent_Price,
          D.Buy_Price,
          D.Color,
          D.Length,
          SC.Name AS Center_Name,
          DI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY D.ID
            ORDER BY DI.ID
          ) AS rn
        FROM Dress D
        LEFT JOIN Services_Centers SC
          ON D.Center_ID = SC.ID
        LEFT JOIN Dress_Images DI
          ON D.ID = DI.Dress_ID
        WHERE D.Status = 1
      )
      SELECT *
      FROM RankedDresses
      WHERE rn = 1
      ORDER BY Rent_Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Dress` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetDress API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بيانات الفساتين",
      error: err.message,
    });
  }
}

async function GetCarsByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
        WITH RankedCars AS (
          SELECT
            C.ID,
            C.Name,
            C.[Number],
            C.Color,
            C.Price,
            SC.Name AS Center_Name,
            CI.Src_Image AS Image,
            ROW_NUMBER() OVER (
              PARTITION BY C.ID
              ORDER BY CI.ID
            ) AS rn
          FROM Cars C
          LEFT JOIN Services_Centers SC 
            ON C.Center_ID = SC.ID
          LEFT JOIN Cars_Images CI 
            ON C.ID = CI.Car_ID
          WHERE C.Status = 1
            AND C.Center_ID = @centerID
        )
        SELECT *
        FROM RankedCars
        WHERE rn = 1
        ORDER BY Price ASC
      `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Cars By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetCarsByCenterId API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب السيارات",
      error: err.message,
    });
  }
}

async function GetSalonsByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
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
        AND H.Center_ID = @centerID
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
      .input("Message", sql.Text, `Select salons By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetSalonsByCenterId API")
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

async function GetAccessoriesByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
      WITH RankedAccessories AS (
        SELECT
          A.ID,
          A.Type,
          A.Pieces,
          A.Price,
          SC.Name AS Center_Name,
          AI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY A.ID
            ORDER BY AI.ID
          ) AS rn
        FROM Accessories A
        LEFT JOIN Services_Centers SC
          ON A.Center_ID = SC.ID
        LEFT JOIN Accessories_Images AI
          ON A.ID = AI.Accessory_ID
        WHERE A.Status = 1
        AND A.Center_ID = @centerID
      )
      SELECT *
      FROM RankedAccessories
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Accessories By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetAccessoriesByCenterId API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب الإكسسوارات",
      error: err.message,
    });
  }
}

async function GetShoesByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
      WITH RankedShoes AS (
        SELECT
          S.ID,
          S.Type,
          S.Color,
          S.Size,
          S.Price,
          SC.Name AS Center_Name,
          SI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY S.ID
            ORDER BY SI.ID
          ) AS rn
        FROM Shoes S
        LEFT JOIN Services_Centers SC
          ON S.Center_ID = SC.ID
        LEFT JOIN Shoes_Images SI
          ON S.ID = SI.Shoes_ID
        WHERE S.Status = 1
        AND S.Center_ID = @centerID
      )
      SELECT *
      FROM RankedShoes
      WHERE rn = 1
      ORDER BY Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Shoes By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetShoesByCenterId API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بيانات الأحذية",
      error: err.message,
    });
  }
}

async function GetDressesByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
      WITH RankedDresses AS (
        SELECT
          D.ID,
          D.Fabric_Type,
          D.Size,
          CASE WHEN D.Rent = 1 THEN 'Yes' ELSE 'No' END AS Rent,
          CASE WHEN D.Buy = 1 THEN 'Yes' ELSE 'No' END AS Buy,
          D.Rent_Price,
          D.Buy_Price,
          D.Color,
          D.Length,
          SC.Name AS Center_Name,
          DI.Src_Image AS Image,
          ROW_NUMBER() OVER (
            PARTITION BY D.ID
            ORDER BY DI.ID
          ) AS rn
        FROM Dress D
        LEFT JOIN Services_Centers SC
          ON D.Center_ID = SC.ID
        LEFT JOIN Dress_Images DI
          ON D.ID = DI.Dress_ID
        WHERE D.Status = 1
        AND D.Center_ID = @centerID
      )
      SELECT *
      FROM RankedDresses
      WHERE rn = 1
      ORDER BY Rent_Price ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select Dress By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetDressByCenterId API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);


  } catch (err) {
    console.error("SQL ERROR 🔥:", err);
    res.status(500).json({
      message: "❌ خطأ أثناء جلب بيانات الفساتين",
      error: err.message,
    });
  }
}

async function GetWeddingDressesByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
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
        AND W.Center_ID = @centerID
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
      .input("Message", sql.Text, `Select Wedding Dress By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetWeddingDressByCenterId API")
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

async function GetWeddingSuitsByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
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
        AND WS.Center_ID = @centerID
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
      .input("Message", sql.Text, `Select Wedding Suit By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetWeddingSuitByCenterId API")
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

async function GetFlowersByCenterId(req, res) {
  const { centerID } = req.params;
  try {
    const pool = await connectDB();

    const result = await pool.request().input("centerID", centerID).query(`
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
        AND F.Center_ID = @centerID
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
      .input("Message", sql.Text, `Select Flower By Center ID` )
      .input("UserID", sql.Int, Log_ID || null)
      .input("Source", sql.VarChar, "GetFlowerByCenterId API")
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

module.exports = {
  AddCar,
  UpdateCar,
  DeleteCar,
  ShowALLCar,
  ShowALLCarToServiceCenter,

  AddCarImage,
  UpdateCarImage,
  DeleteCarImage,
  ShowCarImage,

  AddFlower,
  UpdateFlower,
  DeleteFlower,
  ShowAllFlower,
  ShowAllFlowerToServiceCenter,

  AddFlowerImage,
  UpdateFlowerImage,
  DeleteFlowerImage,
  ShowFlowerImage,

  AddHairModels,
  UpdateHairModels,
  DeleteHairModels,
  ShowHairModels,
  ShowHairModelsToServiceCenter,

  AddHairModelsImage,
  UpdateHairModelsImage,
  DeleteHairModelsImage,
  ShowHairModelsImage,

  AddShoes,
  UpdateShoes,
  DeleteShoes,
  ShowAllShoes,
  ShowAllShoesToServiceCenter,

  AddShoesImage,
  UpdateShoesImage,
  DeleteShoesImage,
  ShowShoesImage,

  AddAccessories,
  UpdateAccessories,
  DeleteAccessories,
  ShowAccessories,
  ShowAccessoriesToServiceCenter,

  AddAccessoriesImage,
  UpdateAccessoriesImage,
  DeleteAccessoriesImage,
  ShowAccessoriesImage,

  AddDress,
  UpdateDress,
  DeleteDress,
  ShowDress,
  ShowDressToServiceCenter,

  AddDressImage,
  UpdateDressImage,
  DeleteDressImage,
  ShowDressImage,

  AddWeddingDress,
  UpdateWeddingDress,
  DeleteWeddingDress,
  ShowWeddingDress,
  ShowWeddingDressToServiceCenter,

  AddWeddingDressImage,
  UpdateWeddingDressImage,
  DeleteWeddingDressImage,
  ShowWeddingDressImage,

  AddWeddingSuit,
  UpdateWeddingSuit,
  DeleteWeddingSuit,
  ShowWeddingSuit,
  ShowWeddingSuitToServiceCenter,

  AddWeddingSuitImage,
  UpdateWeddingSuitImage,
  DeleteWeddingSuitImage,
  ShowWeddingSuitImage,

  Get3Cars,
  Get3Accessories,
  Get3Shoes,
  Get3Dresses,

  GetCars,
  GetAccessories,
  GetShoes,
  GetDresses,

  GetCarsByCenterId,
  GetSalonsByCenterId,
  GetAccessoriesByCenterId,
  GetShoesByCenterId,
  GetDressesByCenterId,
  GetWeddingDressesByCenterId,
  GetWeddingSuitsByCenterId,
  GetFlowersByCenterId,
  GetLogID,
};
