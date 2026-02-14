const { connectDB } = require("../DB.js");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const sql = require("mssql");
require("dotenv").config();

let log_ID;
// Sign IN Controller

async function signIn(req, res) {
  try {
    const { Username, Password } = req.body;

    const pool = await connectDB();

    const result = await pool
      .request()
      .input("Username", Username)
      .query("SELECT * FROM Users WHERE Username = @Username and Status=1");

    if (result.recordset.length === 0) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    const user = result.recordset[0];
    // ID for Log
    log_ID=user.ID;
    
    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Sign IN")
      .input("Message", sql.Text, `تم تسجيل الدخول` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "Signin API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

    const isMatch = await bcrypt.compare(Password, user.Password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    const roleMap = {
      1: { name: "Super Admin", key: process.env.SUPER_KEY },
      5: { name: "Service Admin", key: process.env.SERVICE_KEY },
      7: { name: "Booking Manager", key: process.env.BOOKING_KEY },
      11: { name: "Customer", key: process.env.CUSTOMERS_KEY },
      default: { name: "Guest", key: process.env.GUESTS_KEY },
    };

    const roleInfo = roleMap[user.Role] || roleMap.default;

    const payload = {
      id: user.ID,
      username: user.username,
      role: user.Role,
    };

    const token = jwt.sign(payload, roleInfo.key, { expiresIn: "1h" });

    // Service Admin
    if (user.Role == 5) {
      const result = await pool.request().input("Username", Username)
        .query(`SELECT
                    U.ID AS UserID,
                    U.First_Name,
                    U.Last_Name,
                    U.Username,
                    U.Email,
                    U.Mobile AS UserMobile,
                
                    SC.ID AS CenterID,
                    SC.Name AS CenterName,
                    SC.Address AS CenterAddress,
                    SC.Mobile AS CenterMobile,
                    SC.Phone AS CenterPhone,
                    SC.Description,
                    SC.Status AS CenterStatus,
                
                    CT.ID AS CenterTypeID,
                    CT.Name AS CenterTypeName,
                    CT.Description AS CenterTypeDescription
                
                FROM dbo.Users U
                INNER JOIN dbo.Services_Centers SC
                    ON U.ID = SC.Admin_ID
                INNER JOIN dbo.Center_Type CT
                    ON SC.Center_Type = CT.ID
                    WHERE U.Username = @Username;
            `);

      return res.json({
        message: "Login successful",
        token,
        expiresIn: "1h",
        user: {
          id: user.ID,
          username: user.Username,
          Name: user.First_Name,
          Name2: user.Last_Name,
          role: user.Role,
          roleName: roleInfo.name,
          pro: result.recordset,
        },
      });
    }

    // Booking Manager
    if (user.Role == 7) {
      const managerID = user.Service_Admin;
      const result = await pool.request().input("ManagerID", managerID)
        .query(`SELECT
                    U.ID AS UserID,
                    U.First_Name,
                    U.Last_Name,
                    U.Username,
                    U.Email,
                    U.Mobile AS UserMobile,
                
                    SC.ID AS CenterID,
                    SC.Name AS CenterName,
                    SC.Address AS CenterAddress,
                    SC.Mobile AS CenterMobile,
                    SC.Phone AS CenterPhone,
                    SC.Description,
                    SC.Status AS CenterStatus,
                
                    CT.ID AS CenterTypeID,
                    CT.Name AS CenterTypeName,
                    CT.Description AS CenterTypeDescription
                
                FROM dbo.Users U
                INNER JOIN dbo.Services_Centers SC
                    ON U.ID = SC.Admin_ID
                INNER JOIN dbo.Center_Type CT
                    ON SC.Center_Type = CT.ID
                    WHERE U.ID = @ManagerID;
            `);

      return res.json({
        message: "Login successful",
        token,
        expiresIn: "1h",
        user: {
          id: user.ID,
          username: user.Username,
          Name: user.First_Name,
          Name2: user.Last_Name,
          role: user.Role,
          roleName: roleInfo.name,
          pro: result.recordset,
        },
      });
    }

    res.json({
      message: "Login successful",
      token,
      expiresIn: "1h",
      user: {
        id: user.ID,
        username: user.Username,
        Name: user.First_Name,
        Name2: user.Last_Name,
        role: user.Role,
        roleName: roleInfo.name,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Error signing in", error: err.message });
  }
}

// get all users

async function getAllUsers(req, res) {
  try {
    const pool = await connectDB();
    const result = await pool.request().query("SELECT * FROM Users");
    res.json(result.recordset);
     await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select All User` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "getAllUsers API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
  } catch (err) {
    console.log(err);

    res
      .status(500)
      .json({ message: "Error fetching users", error: err.message });
  }
}

// Registrition Controller

async function register(req, res) {
  const password = req.body.Password || req.body.ID_number;
  const Role = req.body.Role || 11;

  try {
    const {
      First_Name,
      Last_Name,
      Username,
      Phone,
      Mobile,
      Email,
      Address,
      Status,
      ID_number,
      Service_Admin,
    } = req.body;

    const pool = await connectDB();

    // تحقق من Username
    const checkUsername = await pool
      .request()
      .input("Username", sql.VarChar, Username)
      .query("SELECT * FROM Users WHERE Username = @Username");

    if (checkUsername.recordset.length > 0) {
      return res.status(400).json({ message: "Username already exists" });
    }

    // تحقق من ID_number
    if (ID_number) {
      const checkID = await pool
        .request()
        .input("ID_number", sql.VarChar, ID_number)
        .query("SELECT * FROM Users WHERE ID_number = @ID_number");

      if (checkID.recordset.length > 0) {
        return res.status(400).json({ message: "ID number already exists" });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool
      .request()
      .input("First_Name", sql.VarChar, First_Name)
      .input("Last_Name", sql.VarChar, Last_Name)
      .input("Username", sql.VarChar, Username)
      .input("Password", sql.VarChar, hashedPassword)
      .input("Phone", sql.VarChar, Phone)
      .input("Mobile", sql.VarChar, Mobile)
      .input("Email", sql.VarChar, Email)
      .input("Address", sql.VarChar, Address)
      .input("Role", sql.Int, Role)
      .input("Status", sql.Int, Status)
      .input("ID_number", sql.VarChar, ID_number)
      .input("Service_Admin", sql.Int, Service_Admin || null)
      .query(
        `INSERT INTO Users 
          (First_Name, Last_Name, Username, Password, Phone, Mobile, Email, Address, Role, Status, ID_number,Service_Admin) 
         VALUES 
          (@First_Name, @Last_Name, @Username, @Password, @Phone, @Mobile, @Email, @Address, @Role, @Status, @ID_number,@Service_Admin)`,
      );

      await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Register")
      .input("Message", sql.Text, `Register` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "Register API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

    const newUserResult = await pool
      .request()
      .input("Username", sql.VarChar, Username)
      .query("SELECT * FROM Users WHERE Username = @Username");

    const user = newUserResult.recordset[0];

    const roleMap = {
      1: { name: "Super Admin", key: process.env.SUPER_KEY },
      5: { name: "Service Admin", key: process.env.SERVICE_KEY },
      7: { name: "Booking Manager", key: process.env.BOOKING_KEY },
      11: { name: "Customer", key: process.env.CUSTOMERS_KEY },
      default: { name: "Guest", key: process.env.GUESTS_KEY },
    };

    const roleInfo = roleMap[user.Role] || roleMap.default;

    const payload = {
      id: user.ID,
      username: user.Username,
      role: user.Role,
    };

    const token = jwt.sign(payload, roleInfo.key, { expiresIn: "1h" });

    res.json({
      message: "Account Created successfully",
      token,
      expiresIn: "1h",
      user: {
        id: user.ID,
        username: user.Username,
        Name: user.First_Name,
        role: user.Role,
        roleName: roleInfo.name,
      },
    });
  } catch (err) {
    console.log(err);
    res
      .status(500)
      .json({ message: "Error registering user", error: err.message });
  }
}

// Role Controller

async function AddUserRole(req, res) {
  const { Roles, Description, Status } = req.body;

  try {
    const pool = await connectDB();

    await pool
      .request()
      .input("Roles", sql.VarChar, Roles)
      .input("Description", sql.VarChar, Description)
      .input("Status", sql.Int, Status).query(`
        INSERT INTO User_Roles (Roles, Description, Status)
        VALUES (@Roles, @Description, @Status)
      `);

    res.send("تمت إضافة الصلاحية بنجاح ✔");
    
    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Insert")
      .input("Message", sql.Text, `Add Role` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "AddUserRole API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);


  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء إضافة الصلاحية");
  }
}

async function GetAllUserRoles(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
        SELECT ID, Roles, Description, Status
        FROM User_Roles
        ORDER BY Roles
      `);

    res.json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get All Role` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "GetAllUserRoles API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
    
  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء جلب الصلاحيات المفعّلة");
  }
}

async function UserRoleStatus(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("RoleID", sql.Int, id).query(`
        UPDATE User_Roles
        SET Status = CASE 
                        WHEN Status = 1 THEN 0
                        ELSE 1
                     END
        WHERE ID = @RoleID;

        SELECT Status FROM User_Roles WHERE ID = @RoleID;
      `);

    if (result.recordset.length === 0) {
      return res.status(404).send("الصلاحية غير موجودة");
    }

    const newStatus = result.recordset[0].Status;

    res.send(
      newStatus === 1
        ? "تم تفعيل الصلاحية بنجاح ✔"
        : "تم إلغاء تفعيل الصلاحية بنجاح ✔",
    );
    
    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Role Status` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "UserRoleStatus API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).send("خطأ أثناء تحديث حالة الصلاحية");
  }
}

//////////

async function roleCheck(req, res) {
  const auth = req.headers.authorization;
  const token = auth.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.SERVICE_KEY);
    res.json({ message: "valid token", decoded });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Check")
      .input("Message", sql.Text, `roleCheck` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "roleCheck API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    res.status(401).json({ message: "invalid token", err });
  }
}

async function DeleteUser(req, res) {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({ message: "No token provided" });
  }

  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "User ID is required" });
  }

  try {
    const token = authorization.split(" ")[1];
    jwt.verify(token, process.env.SUPER_KEY);

    const pool = await connectDB();

    // استرجع الحالة الحالية للمستخدم
    const userResult = await pool
      .request()
      .query(`SELECT Status FROM Users WHERE ID = ${id}`);

    if (userResult.recordset.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const currentStatus = userResult.recordset[0].Status;
    const newStatus = currentStatus === 1 ? 0 : 1;

    // حدث الحالة
    await pool
      .request()
      .query(`UPDATE Users SET Status = ${newStatus} WHERE ID = ${id}`);

    res.json({
      message: `User status updated successfully`,
      status: newStatus,
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Delete")
      .input("Message", sql.Text, `Delete User` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "DeleteUser API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.log(err);
    res
      .status(500)
      .json({ message: "Error toggling user status", error: err.message });
  }
}

async function UpdateUser(req, res) {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({ message: "No token provided" });
  }

  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ message: "User ID is required" });
  }

  const {
    First_Name,
    Last_Name,
    Username,
    Phone,
    Mobile,
    Email,
    Address,
    Role,
    ID_number,
  } = req.body;

  try {
    // ✅ Verify token
    const token = authorization.split(" ")[1];
    jwt.verify(token, process.env.SUPER_KEY);

    const pool = await connectDB();
    const result = await pool
      .request()
      .input("ID", id)
      .input("First_Name", First_Name)
      .input("Last_Name", Last_Name)
      .input("Username", Username)
      .input("Phone", Phone)
      .input("Mobile", Mobile)
      .input("Email", Email)
      .input("Address", Address)
      .input("Role", Role)
      .input("ID_number", ID_number).query(`
        UPDATE Users
        SET
          First_Name = @First_Name,
          Last_Name  = @Last_Name,
          Username   = @Username,
          Phone      = @Phone,
          Mobile     = @Mobile,
          Email      = @Email,
          Address    = @Address,
          Role       = @Role,
          ID_number  = @ID_number
        WHERE ID = @ID
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "✅ User updated successfully" });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update User` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "UpdateUser API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "❌ Error updating user",
      error: err.message,
    });
  }
}

async function getUserRoles(req, res) {
  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      SELECT ID, Roles, Description
      FROM dbo.User_Roles
      WHERE Status = 1
      ORDER BY Roles ASC
    `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get User Role` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "getUserRole API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);
  } catch (err) {
    console.log(err);
  }
}

async function ResetPassword(req, res) {
  const authorization = req.headers.authorization;
  const { id } = req.params;

  if (!authorization) {
    return res.status(401).json({ message: "No token provided" });
  }

  if (!id) {
    return res.status(400).json({ message: "User ID is required" });
  }

  try {
    // تحقق من صلاحية التوكن
    const token = authorization.split(" ")[1];
    jwt.verify(token, process.env.SUPER_KEY);

    const pool = await connectDB();

    // جلب رقم الهوية من قاعدة البيانات
    const userResult = await pool.request().query(`
      SELECT ID_number FROM Users WHERE ID = ${id}
    `);

    if (!userResult.recordset || userResult.recordset.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const defaultPassword = userResult.recordset[0].ID_number;

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultPassword, salt);

    await pool.request().query(`
      UPDATE Users
      SET Password = '${hashedPassword}'
      WHERE ID = ${id}
    `);

    res.json({
      message: "Password has been reset successfully",
      newPassword: defaultPassword,
    });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Password` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "ReserPassword API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.log(err);
    res
      .status(500)
      .json({ message: "Error resetting password", error: err.message });
  }
}

async function getUserById(req, res) {
  const { id } = req.params;
  try {
    const pool = await connectDB();
    const result = await pool.request().input("ID", id).query(`
      SELECT *
      FROM Users
      WHERE ID = @ID
    `);
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(result.recordset[0]);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Select User By ID` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "getUserById API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.log(err);
    res
      .status(500)
      .json({ message: "Error fetching user", error: err.message });
  }
}

async function UpdateCustomer(req, res) {
  const { id } = req.params;

  const {
    First_Name,
    Last_Name,
    Username,
    Phone,
    Mobile,
    Email,
    Address,
    ID_number,
  } = req.body;

  try {
    const pool = await connectDB();
    const result = await pool
      .request()
      .input("ID", id)
      .input("First_Name", First_Name)
      .input("Last_Name", Last_Name)
      .input("Username", Username)
      .input("Phone", Phone)
      .input("Mobile", Mobile)
      .input("Email", Email)
      .input("Address", Address)
      .input("ID_number", ID_number).query(`
        UPDATE Users
        SET
          First_Name = @First_Name,
          Last_Name  = @Last_Name,
          Username   = @Username,
          Phone      = @Phone,
          Mobile     = @Mobile,
          Email      = @Email,
          Address    = @Address
        WHERE ID = @ID
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "User updated successfully" });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Customer` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "UpdateCustomer API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Error updating user",
      error: err.message,
    });
  }
}

async function UpdateCustomerPassword(req, res) {
  const { id } = req.params;
  const { oldPassword, newPassword, confirmPassword } = req.body;

  if (!id) return res.status(400).json({ message: "User ID is required" });
  if (!oldPassword || !newPassword || !confirmPassword)
    return res.status(400).json({ message: "All fields are required" });
  if (newPassword !== confirmPassword)
    return res
      .status(400)
      .json({ message: "New password and confirm password do not match" });

  try {
    const pool = await connectDB();

    const result = await pool.request().query(`
      SELECT Password FROM Users WHERE ID = ${id}
    `);

    if (!result.recordset || result.recordset.length === 0)
      return res.status(404).json({ message: "User not found" });

    const currentHashedPassword = result.recordset[0].Password;

    const isMatch = await bcrypt.compare(oldPassword, currentHashedPassword);
    if (!isMatch)
      return res.status(400).json({ message: "Old password is incorrect" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await pool.request().query(`
      UPDATE Users
      SET Password = '${hashedPassword}'
      WHERE ID = ${id}
    `);

    res.json({ message: "Password updated successfully" });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Customer Password` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "UpdateCustomerPassword API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.log(err);
    res
      .status(500)
      .json({ message: "Error updating password", error: err.message });
  }
}

async function UpdateUserAdmin(req, res) {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ message: "User ID is required" });
  }

  const { First_Name, Last_Name, Mobile, Email, Address } = req.body;

  try {
    const pool = await connectDB();
    const result = await pool
      .request()
      .input("ID", id)
      .input("First_Name", First_Name)
      .input("Last_Name", Last_Name)
      .input("Mobile", Mobile)
      .input("Email", Email)
      .input("Address", Address).query(`
        UPDATE Users
        SET
          First_Name = @First_Name,
          Last_Name  = @Last_Name,
          Mobile     = @Mobile,
          Email      = @Email,
          Address    = @Address
        WHERE ID = @ID
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "✅ User updated successfully" });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update User` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "UpdateUserAdmin API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "❌ Error updating user",
      error: err.message,
    });
  }
}

// Reservation

async function createReservation(req, res) {
  const {
    Date: dateStr,
    Time: timeStr,
    Flag,
    Coustomer_ID,
    Payment,
  } = req.body;

  const authorization = req.headers.authorization;
  if (!authorization) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    // التحقق من التوكن
    const token = authorization.split(" ")[1];
    jwt.verify(token, process.env.CUSTOMERS_KEY);

    const pool = await connectDB();

    // استعلام الإدراج
    const query = `
      INSERT INTO Reservations (Date, Time, Flag, Coustomer_ID, Payment)
      OUTPUT INSERTED.*
      VALUES (@Date, @Time, @Flag, @Coustomer_ID, @Payment);
    `;

    // تنفيذ الاستعلام
    const result = await pool
      .request()
      .input("Date", sql.Date, dateStr)
      .input("Time", sql.VarChar, timeStr)
      .input("Flag", sql.Int, Flag)
      .input("Coustomer_ID", sql.Int, Coustomer_ID)
      .input("Payment", sql.Int, Payment)
      .query(query);

    res.status(201).json(result.recordset[0]);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Create")
      .input("Message", sql.Text, `Reservation` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "createReservation API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
}

async function itemReservation(req, res) {
  const { serviceID, rID, center } = req.body;
  const { table } = req.params;

  const authorization = req.headers.authorization;
  if (!authorization) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    // التحقق من التوكن
    const token = authorization.split(" ")[1];
    jwt.verify(token, process.env.CUSTOMERS_KEY);

    const pool = await connectDB();

    // استعلام الإدراج
    const query =
      table == "Lounge_Reservation"
        ? `
      INSERT INTO ${table} (Reservation_ID, Lounge_ID)
      OUTPUT INSERTED.*
      VALUES (@ReservationID, @Lounge_ID);
    `
        : `
      INSERT INTO ${table} ( Service_ID, Reservation_ID, Center_ID)
      OUTPUT INSERTED.*
      VALUES ( @ServiceID, @ReservationID, @CenterID);
    `;

    // تنفيذ الاستعلام
    const result =
      table == "Lounge_Reservation"
        ? await pool
            .request()
            .input("ReservationID", sql.Int, rID)
            .input("Lounge_ID", sql.Int, center)
            .query(query)
        : await pool
            .request()
            .input("ServiceID", sql.Int, serviceID)
            .input("ReservationID", sql.Int, rID)
            .input("CenterID", sql.Int, center)
            .query(query);

    res.status(201).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "insert")
      .input("Message", sql.Text, `Item Reservation` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "itemReservation API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);


  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
}

async function getAllReservationsWithItem(req, res) {
  const { id, table } = req.params;

  try {
    const pool = await connectDB();

    const query =
      table == "Lounge_Reservation"
        ? ` SELECT 
          R.ID AS Reservation_ID,
          R.Date,
          R.Time,
          R.Flag,
          R.Coustomer_ID,
      
          IR.ID AS CarReservation_ID,
          IR.Lounge_ID
      FROM Reservations R
      LEFT JOIN ${table} IR
          ON R.ID = IR.Reservation_ID
      WHERE IR.Lounge_ID = ${id}
      ORDER BY R.ID DESC;`
        : `
            SELECT 
          R.ID AS Reservation_ID,
          R.Date,
          R.Time,
          R.Flag,
          R.Coustomer_ID,
      
          IR.ID AS CarReservation_ID,
          IR.Service_ID,
          IR.Center_ID
      FROM Reservations R
      LEFT JOIN ${table} IR
          ON R.ID = IR.Reservation_ID
      WHERE IR.Service_ID = ${id}
      ORDER BY R.ID DESC;
      
    `;

    const result = await pool.request().query(query);

    res.status(200).json(result.recordset);
    
    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get All Reservation With Item` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "getAllReservationWithItem API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
}

async function getCustomerReservation(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("customerID", sql.Int, id).query(`
        SELECT 
          [Reservation ID],
          [Date],
          [Time],
          status AS [Payment Status],
          Payment,
          Note,
          [Center Name],
          [Service Name],
          [Sevice Type]
        FROM Reservations_Details
        WHERE [Coustomer ID] = @customerID
        ORDER BY [Reservation Date] DESC
      `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Select")
      .input("Message", sql.Text, `Get Customer Reservation` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "getCustomerReservation API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("Error fetching reservations:", err);
    res.status(500).json({ message: "Server error" });
  }
}

async function getAllReservationForAdmin(req, res) {
  const { id } = req.params;

  try {
    const pool = await connectDB();

    const result = await pool.request().input("customerID", sql.Int, id).query(`
        SELECT 
          [Reservation ID],
          [Date],
          [Time],
          status AS [Payment Status],
          Payment,
          Note,
          [Center Name],
          [Service Name],
          [Sevice Type]
        FROM Reservations_Details
        ORDER BY [Reservation Date] DESC
      `);

    res.status(200).json(result.recordset);

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "select")
      .input("Message", sql.Text, `Get All Reservation For Admin` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "UpdateUser API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error("Error fetching reservations:", err);
    res.status(500).json({ message: "Server error" });
  }
}

async function UpdateReservationStatus(req, res) {
  const { id } = req.params;
  const { Note, Flag } = req.body;

  try {
    const pool = await connectDB();

    let newStatus = 0;

    if (Flag == "Paid") {
      newStatus = 1;
    } else if (Flag == "Not Paid") {
      newStatus = 0;
    } else if (Flag == "Cancelled") {
      newStatus = 2;
    } else {
      newStatus = 0;
    }

    // استعلام التحديث
    const query = `
      UPDATE Reservations
      SET Flag = @Flag,
          Note = @Note
      WHERE ID = @id;
    `;

    // تنفيذ الاستعلام
    await pool
      .request()
      .input("Flag", sql.Int, newStatus)
      .input("Note", sql.NVarChar, Note)
      .input("id", sql.Int, id)
      .query(query);

    res.status(200).json({ message: "Reservation updated successfully" });

    await pool
      .request()
      .input("Event_Time", sql.DateTime, new Date())
      .input("Event_Type", sql.VarChar, "Update")
      .input("Message", sql.Text, `Update Reservation Status` )
      .input("UserID", sql.Int, log_ID || null)
      .input("Source", sql.VarChar, "UpdateReservationStatus API")
      .query(`
        INSERT INTO Logs (Event_Time, Event_Type, Message, UserID, Source)
        VALUES (@Event_Time, @Event_Type, @Message, @UserID, @Source)
      `);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
}

module.exports = {
  signIn,
  register,
  getAllUsers,
  DeleteUser,
  UpdateUser,
  getUserRoles,
  ResetPassword,
  getUserById,
  UpdateCustomer,
  UpdateCustomerPassword,
  createReservation,
  itemReservation,
  getAllReservationsWithItem,
  getCustomerReservation,
  AddUserRole,
  GetAllUserRoles,
  UserRoleStatus,
  getAllReservationForAdmin,
  UpdateReservationStatus,
  UpdateUserAdmin,
};
