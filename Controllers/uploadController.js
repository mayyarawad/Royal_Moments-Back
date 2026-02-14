const { connectDB } = require("../DB");
const sql = require("mssql");

async function uploadFiles(req, res) {
  // 🔹 تعريف جميع الجداول المدعومة
  const imageTables = {
    Car: {
      query: `
        INSERT INTO Cars_Images (Src_Image, Car_ID)
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Flower: {
      query: `
        INSERT INTO Flowers_Images (Src_Image, Flower_ID)
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Weddingdress: {
      query: `
        INSERT INTO Wedding_Dress_Images (Src_Image, Wedding_Dress_ID)
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Dress: {
      query: `
        INSERT INTO Dress_Images (Src_Image, Dress_ID)
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Salon: {
      query: `
        INSERT INTO Hair_Models_Images (Src_Image, Hair_Model_ID)  
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Shoes: {
      query: `
        INSERT INTO Shoes_Images (Src_Image, Shoes_ID)  
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Accessories: {
      query: `
        INSERT INTO Accessories_Images (Src_Image, Accessory_ID)
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Suits: {
      query: `
        INSERT INTO Wedding_Suit_Images (Src_Image, Wedding_Suit_ID)
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Venue: {
      query: `
        INSERT INTO Lounge_Images (Src_Image, Lounge_ID) 
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    EditeVenue360: {
      query: `
        UPDATE Images360
          SET Src_Image = @Src_Image
          WHERE Lounge_ID = @Item_ID;
      `,
    },
    Center: {
      query: `
        INSERT INTO Center_Images (Src_Image, Center_ID)  
        VALUES (@Src_Image, @Item_ID)
      `,
    },
    Profile: {
      query: `
        UPDATE Users
          SET Profile_Picture = @Src_Image
          WHERE ID = @Item_ID ;
      `,
    },
    UserIdpic: {
      query: `
        UPDATE Users
          SET ID_Picture = @Src_Image
          WHERE ID = @Item_ID ;
      `,
    },
    ProfileEditeImage: {
      query: `
      UPDATE Users
          SET Profile_Picture = @Src_Image
          WHERE ID = @Item_ID ;
      `,
    },
  };
  try {
    const files = req.files;
    const { itemID, itemTypes } = req.body;

    if (!req.files) {
      return res
        .status(400)
        .json({ message: "itemID, itemTypes, and files are required" });
    }

    // 🛑 تحقق من الملفات
    if (!files || files.length === 0) {
      return res.status(400).json({
        message: "No files uploaded",
      });
    }

    // 🛑 تحقق من نوع العنصر
    if (!imageTables[itemTypes]) {
      return res.status(400).json({
        message: "Invalid itemTypes",
        received: itemTypes,
      });
    }

    // 🔹 تحويل الملفات إلى مسارات
    const filePaths = files.map((file) => `/uploads/${file.filename}`);

    const pool = await connectDB();

    // 🔹 إدخال الصور في الجدول المناسب
    await pool
      .request()
      .input("Src_Image", sql.VarChar, JSON.stringify(filePaths))
      .input("Item_ID", sql.Int, itemID)
      .query(imageTables[itemTypes].query);

    return res.status(200).json({
      message: "Files uploaded successfully",
      paths: filePaths,
      itemTypes,
      itemID,
    });
  } catch (error) {
    console.error("Upload error:", error);

    return res.status(500).json({
      message: "Server error while uploading files",
    });
  }
}

module.exports = { uploadFiles };
