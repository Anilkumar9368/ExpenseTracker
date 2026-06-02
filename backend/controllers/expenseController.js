import expenseModel from "../models/expenseModel.js";
import getDateRange from "../utils/dateFilter.js";
import XLSX from "xlsx";

//add expense
export async function addExpense(req, res) {
    const userId = req.user.id;
    const { description, amount, category, date } = req.body;

    try {
        if (!description || !amount || !category || !date) {
            return res.status(400).json({ success: false, message: "Please fill all the fields" });
        }
        const newExpense = new expenseModel({
            userId,
            description,
            amount,
            category,
            date: new Date(date),
        });
        await newExpense.save();
        res.status(201).json({ success: true, message: "Expense added successfully" });
    } catch (error) {
        console.log("Error adding expense:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

// to all get expense
export async function getAllExpense(req, res) {
    const userId = req.user.id;
    try {
        const expense = await expenseModel.find({ userId }).sort({ date: -1 });
        res.json(expense);
    } catch (error) {
        console.log("Error fetching expenses:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

// update expense
export async function updateExpense(req, res) {
    const {id} = req.params;
    const userId = req.user.id;
    const { description, amount } = req.body;

    try {
        const updatedExpense = await expenseModel.findOneAndUpdate(
            { id: id, userId }, 
            { description, amount },
            { new: true }
        );
        if (!updatedExpense) {
            return res.status(404).json({ success: false, message: "Expense not found" });
        }
        res.json({ success: true, message: "Expense updated successfully", data: updatedExpense });
    } catch (error) {
        console.log("Error updating expense:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

// delete an expense
export async function deleteExpense(req, res) {
    try {
        const expense = await expenseModel.findByIdAndDelete({id: req.params.id, userId: req.user.id});
        if (!expense) {
            return res.status(404).json({ success: false, message: "Expense not found" });
        }
        res.json({ success: true, message: "Expense deleted successfully" });
    } catch(error){
        console.log("Error deleting expense:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

//  download excel for expense
export async function downloadExpenseExcel(req, res) {
    const userId = req.user.id;
    try {
        const expense = await expenseModel.find({ userId }).sort({ date: -1 });
        const plainData = expense.map((exp) => ({
            Description: exp.description,
            Amount: exp.amount,
            Category: exp.category,
            Date: new Date(exp.date).toLocaleDateString(),
        }));
        const worksheet = XLSX.utils.json_to_sheet(plainData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "expenseModel");
        XLSX.writeFile(workbook, "expense_details.xlsx");
        res.download("expense_details.xlsx");
    } catch (error) {
        console.log("Error fetching expense:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

// to get overview of expense
export async function getExpenseOverview(req, res) {
    try {
        const userId = req.user.id;
        const { range = "monthly" } = req.query;
        const { start, end } = getDateRange(range);
        const expense = await expenseModel.find({ userId, date: { $gte: start, $lte: end } }).sort({ date: -1 });
        const totalExpense = expense.reduce((acc, cur) => acc + cur.amount, 0);
        const averageExpense =
          expense.length > 0 ? totalExpense / expense.length : 0;
        const numberOfTransactions = expense.length;
        const recentTransactions = expense.slice(0, 5);
        res.json({
            success: true,
            date: {
                totalExpense,
                averageExpense,
                numberOfTransactions,
                recentTransactions,
                range
            }
        });
    } catch (error) {
        console.log("Error fetching expense overview:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
}