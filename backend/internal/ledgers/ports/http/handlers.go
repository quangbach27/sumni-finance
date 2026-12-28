package http

import (
	"context"
	"errors"

	openapi_types "github.com/oapi-codegen/runtime/types"
	common "github.com/quangbach27/golang-common"
	"github.com/quangbach27/golang-common/http/auth"

	"backend/internal/ledgers/apps/commands"
	"backend/internal/ledgers/apps/queries"
	"backend/internal/ledgers/domain"
	"backend/internal/shared"
	"backend/internal/utils"
)

type Handlers struct {
	commandHandlers *commands.Handlers
	queryHandlers   *queries.Handlers
}

var _ StrictServerInterface = (*Handlers)(nil)

func NewHandlers(
	commandHandlers *commands.Handlers,
	queryHandlers *queries.Handlers,
) (*Handlers, error) {
	var errs []error

	if commandHandlers == nil {
		errs = append(errs, errors.New("command handlers can't be nil"))
	}

	if queryHandlers == nil {
		errs = append(errs, errors.New("query handlers can't be nil"))
	}

	if len(errs) != 0 {
		return nil, errors.Join(errs...)
	}

	return &Handlers{
		commandHandlers: commandHandlers,
		queryHandlers:   queryHandlers,
	}, nil
}

func Register(router EchoRouter, handlers *Handlers) {
	RegisterHandlers(
		router,
		NewStrictHandler(handlers, nil),
	)
}

// sessionFromRequest returns the authenticated session of the request. The
// commands and queries authorize it and derive the org id from it.
func sessionFromRequest(ctx context.Context) (*auth.Session, error) {
	session, ok := auth.SessionFromContext(ctx)
	if !ok || session == nil {
		return nil, common.NewUnauthorizedError("session-required", "an authenticated session is required")
	}

	return session, nil
}

func (h *Handlers) CreateFundSource(ctx context.Context, request CreateFundSourceRequestObject) (CreateFundSourceResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	body := request.Body

	cmd := commands.CreateFundSource{
		Session:      session,
		Name:         body.Name,
		Type:         body.Type,
		StartBalance: body.StartBalance,
		Currency:     body.Currency,
		OwnerName:    body.Details.OwnerName,
	}

	// Missing bank fields become zero values (0 for bin) so the domain factory reports them.
	if body.Type == domain.FundSourceTypeBank {
		cmd.Bank = &commands.BankInput{
			BankCode:      utils.SafeDeref(body.Details.BankCode, ""),
			BankBin:       utils.SafeDeref(body.Details.BankBin, 0),
			BankShortName: utils.SafeDeref(body.Details.BankShortName, ""),
			AccountNumber: utils.SafeDeref(body.Details.AccountNumber, ""),
		}
	}

	fundSourceUUID, err := h.commandHandlers.CreateFundSource(ctx, cmd)
	if err != nil {
		return nil, err
	}

	return CreateFundSource201JSONResponse{FundSourceUuid: fundSourceUUID}, nil
}

func (h *Handlers) OpenLedgerPeriod(ctx context.Context, request OpenLedgerPeriodRequestObject) (OpenLedgerPeriodResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	body := request.Body

	periodUUID, err := h.commandHandlers.OpenLedgerPeriod(ctx, commands.OpenLedgerPeriod{
		Session:         session,
		Name:            body.Name,
		OpenDate:        body.OpenDate,
		CloseDate:       body.CloseDate,
		FundSourceUUIDs: body.FundSourceUuids,
	})
	if err != nil {
		return nil, err
	}

	return OpenLedgerPeriod201JSONResponse{LedgerPeriodUuid: periodUUID}, nil
}

func (h *Handlers) PostLedgerEntries(ctx context.Context, request PostLedgerEntriesRequestObject) (PostLedgerEntriesResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	body := request.Body

	entries := make([]commands.LedgerEntryInput, 0, len(body.Entries))
	for _, e := range body.Entries {
		entries = append(entries, commands.LedgerEntryInput{
			Amount:       e.Amount,
			Direction:    e.Direction,
			Description:  e.Description,
			OccurredAt:   e.OccurredAt,
			CategoryUUID: e.CategoryUuid,
			MemberUUID:   e.MemberUuid,
		})
	}

	entryUUIDs, err := h.commandHandlers.PostLedgerEntries(ctx, commands.PostLedgerEntries{
		Session:          session,
		LedgerPeriodUUID: request.LedgerPeriodUuid,
		FundSourceUUID:   body.FundSourceUuid,
		Entries:          entries,
	})
	if err != nil {
		return nil, err
	}

	return PostLedgerEntries201JSONResponse{LedgerEntryUuids: entryUUIDs}, nil
}

func (h *Handlers) CloseLedgerPeriod(ctx context.Context, request CloseLedgerPeriodRequestObject) (CloseLedgerPeriodResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.commandHandlers.CloseLedgerPeriod(ctx, commands.CloseLedgerPeriod{
		Session:          session,
		LedgerPeriodUUID: request.LedgerPeriodUuid,
	}); err != nil {
		return nil, err
	}

	return CloseLedgerPeriod204Response{}, nil
}

func (h *Handlers) ReopenLedgerPeriod(ctx context.Context, request ReopenLedgerPeriodRequestObject) (ReopenLedgerPeriodResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.commandHandlers.ReopenLedgerPeriod(ctx, commands.ReopenLedgerPeriod{
		Session:          session,
		LedgerPeriodUUID: request.LedgerPeriodUuid,
		Reason:           request.Body.Reason,
	}); err != nil {
		return nil, err
	}

	return ReopenLedgerPeriod204Response{}, nil
}

func (h *Handlers) GenerateLedgerPeriodReport(ctx context.Context, request GenerateLedgerPeriodReportRequestObject) (GenerateLedgerPeriodReportResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	reportUUID, err := h.commandHandlers.GenerateLedgerPeriodReport(ctx, commands.GenerateLedgerPeriodReport{
		Session:          session,
		LedgerPeriodUUID: request.LedgerPeriodUuid,
	})
	if err != nil {
		return nil, err
	}

	return GenerateLedgerPeriodReport200JSONResponse{ReportUuid: reportUUID}, nil
}

func (h *Handlers) GetLedgerPeriodReport(ctx context.Context, request GetLedgerPeriodReportRequestObject) (GetLedgerPeriodReportResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	snapshot, err := h.queryHandlers.GetLedgerPeriodReport(ctx, queries.GetLedgerPeriodReport{
		Session:    session,
		ReportUUID: request.ReportUuid,
	})
	if err != nil {
		return nil, err
	}

	return GetLedgerPeriodReport200JSONResponse(snapshot), nil
}

func (h *Handlers) ReconcileLedgerPeriod(ctx context.Context, request ReconcileLedgerPeriodRequestObject) (ReconcileLedgerPeriodResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.commandHandlers.ReconcileLedgerPeriod(ctx, commands.ReconcileLedgerPeriod{
		Session:          session,
		LedgerPeriodUUID: request.LedgerPeriodUuid,
	}); err != nil {
		return nil, err
	}

	return ReconcileLedgerPeriod204Response{}, nil
}

func (h *Handlers) ReconcileFundSourceStatements(ctx context.Context, request ReconcileFundSourceStatementsRequestObject) (ReconcileFundSourceStatementsResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	statements := make([]domain.StatementActualBalance, 0, len(request.Body.Statements))
	for _, s := range request.Body.Statements {
		statements = append(statements, domain.StatementActualBalance{
			StatementUUID: s.StatementUuid,
			ActualBalance: s.ActualBalance,
		})
	}

	if err := h.commandHandlers.ReconcileFundSourceStatements(ctx, commands.ReconcileFundSourceStatements{
		Session:          session,
		LedgerPeriodUUID: request.LedgerPeriodUuid,
		Statements:       statements,
	}); err != nil {
		return nil, err
	}

	return ReconcileFundSourceStatements204Response{}, nil
}

func (h *Handlers) ListFundSourceStatements(ctx context.Context, request ListFundSourceStatementsRequestObject) (ListFundSourceStatementsResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	statements, err := h.queryHandlers.ListFundSourceStatements(ctx, queries.ListFundSourceStatements{
		Session:          session,
		LedgerPeriodUUID: request.LedgerPeriodUuid,
	})
	if err != nil {
		return nil, err
	}

	items := make([]FundSourceStatement, 0, len(statements))
	for _, st := range statements {
		items = append(items, FundSourceStatement{
			Uuid:           domain.FundSourceStatementUUID{UUID: common.MustUUIDFromString(st.UUID)},
			FundSourceUuid: domain.FundSourceUUID{UUID: common.MustUUIDFromString(st.FundSourceUUID)},
			OpeningBalance: st.OpeningBalance,
			ClosingBalance: st.ClosingBalance,
			ActualBalance:  st.ActualBalance,
			ReconciledBy:   st.ReconciledBy,
			ReconciledAt:   st.ReconciledAt,
		})
	}

	return ListFundSourceStatements200JSONResponse{Items: items}, nil
}

func (h *Handlers) ListLedgerPeriods(ctx context.Context, request ListLedgerPeriodsRequestObject) (ListLedgerPeriodsResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	params := request.Params

	// Missing params become zero values, which NewPageRequest turns into the defaults.
	page, err := shared.NewPageRequest(utils.SafeDeref(params.Page, 0), utils.SafeDeref(params.PageSize, 20))
	if err != nil {
		return nil, err
	}

	result, err := h.queryHandlers.ListLedgerPeriods(ctx, queries.ListLedgerPeriods{
		Session: session,
		Page:    page,
		Status:  params.Status,
	})
	if err != nil {
		return nil, err
	}

	items := make([]LedgerPeriod, 0, len(result.Items))
	for _, p := range result.Items {
		items = append(items, toAPILedgerPeriod(p))
	}

	return ListLedgerPeriods200JSONResponse{
		Items: items,
		PageInfo: PageInfo{
			Page:       result.Page.Page,
			PageSize:   result.Page.PageSize,
			TotalCount: result.Page.TotalCount,
		},
	}, nil
}

func (h *Handlers) GetLedgerPeriod(ctx context.Context, request GetLedgerPeriodRequestObject) (GetLedgerPeriodResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	period, err := h.queryHandlers.GetLedgerPeriod(ctx, queries.GetLedgerPeriod{Session: session, LedgerPeriodUUID: request.LedgerPeriodUuid})
	if err != nil {
		return nil, err
	}

	return GetLedgerPeriod200JSONResponse{LedgerPeriod: toAPILedgerPeriodDetail(period)}, nil
}

func (h *Handlers) GetUnlockedLedgerPeriod(ctx context.Context, _ GetUnlockedLedgerPeriodRequestObject) (GetUnlockedLedgerPeriodResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	period, err := h.queryHandlers.GetUnlockedLedgerPeriod(ctx, queries.GetUnlockedLedgerPeriod{Session: session})
	if err != nil {
		return nil, err
	}

	return GetUnlockedLedgerPeriod200JSONResponse{LedgerPeriod: toAPILedgerPeriodDetail(period)}, nil
}

func toAPILedgerPeriodDetail(period queries.LedgerPeriodDetail) LedgerPeriodDetail {
	statements := make([]LedgerStatementDetail, 0, len(period.Statements))
	for _, st := range period.Statements {
		statements = append(statements, LedgerStatementDetail{
			Uuid:           domain.FundSourceStatementUUID{UUID: common.MustUUIDFromString(st.UUID)},
			OpeningBalance: st.OpeningBalance,
			ClosingBalance: st.ClosingBalance,
			ActualBalance:  st.ActualBalance,
			ReconciledBy:   st.ReconciledBy,
			ReconciledAt:   st.ReconciledAt,
			FundSource:     toAPIFundSource(st.FundSource),
		})
	}

	summaries := make([]CategorySummary, 0, len(period.CategorySummaries))
	for _, cs := range period.CategorySummaries {
		summary := CategorySummary{
			EntryCount:   cs.EntryCount,
			TotalInflow:  cs.TotalInflow,
			TotalOutflow: cs.TotalOutflow,
		}
		if cs.CategoryUUID != nil {
			summary.CategoryUuid = &domain.CategoryUUID{UUID: common.MustUUIDFromString(*cs.CategoryUUID)}
		}

		summaries = append(summaries, summary)
	}

	base := toAPILedgerPeriod(period.LedgerPeriod)

	return LedgerPeriodDetail{
		Uuid:              base.Uuid,
		Name:              base.Name,
		OpeningBalance:    base.OpeningBalance,
		ClosingBalance:    base.ClosingBalance,
		OpenDate:          base.OpenDate,
		CloseDate:         base.CloseDate,
		Status:            base.Status,
		ReopenReason:      base.ReopenReason,
		ReopenedAt:        base.ReopenedAt,
		ReconciledAt:      base.ReconciledAt,
		ReportUuid:        base.ReportUuid,
		TotalInflow:       period.TotalInflow,
		TotalOutflow:      period.TotalOutflow,
		EntryCount:        period.EntryCount,
		Statements:        statements,
		CategorySummaries: summaries,
	}
}

func toAPILedgerPeriod(p queries.LedgerPeriod) LedgerPeriod {
	return LedgerPeriod{
		Uuid:           domain.LedgerPeriodUUID{UUID: common.MustUUIDFromString(p.UUID)},
		Name:           p.Name,
		OpeningBalance: p.OpeningBalance,
		ClosingBalance: p.ClosingBalance,
		OpenDate:       p.OpenDate,
		CloseDate:      p.CloseDate,
		Status:         common.MustEnum[domain.LedgerStatus](p.Status),
		ReopenReason:   p.ReopenReason,
		ReopenedAt:     p.ReopenedAt,
		ReconciledAt:   p.ReconciledAt,
		ReportUuid:     toAPIReportUUID(p.ReportUUID),
	}
}

func toAPIReportUUID(id *string) *domain.ReportUUID {
	if id == nil {
		return nil
	}

	return &domain.ReportUUID{UUID: common.MustUUIDFromString(*id)}
}

func (h *Handlers) ListFundSources(ctx context.Context, _ ListFundSourcesRequestObject) (ListFundSourcesResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	fundSources, err := h.queryHandlers.ListFundSources(ctx, queries.ListFundSources{Session: session})
	if err != nil {
		return nil, err
	}

	items := make([]FundSource, 0, len(fundSources))
	for _, fs := range fundSources {
		items = append(items, toAPIFundSource(fs))
	}

	return ListFundSources200JSONResponse{FundSources: items}, nil
}

func toAPIFundSource(fs queries.FundSource) FundSource {
	details := FundSourceDetails{OwnerName: fs.Details.OwnerName}
	if bank := fs.Details.Bank; bank != nil {
		details.BankCode = &bank.BankCode
		details.BankBin = &bank.BankBin
		details.BankShortName = &bank.BankShortName
		details.AccountNumber = &bank.AccountNumber
	}

	return FundSource{
		Uuid:     domain.FundSourceUUID{UUID: common.MustUUIDFromString(fs.UUID)},
		Name:     fs.Name,
		Type:     common.MustEnum[domain.FundSourceType](fs.Type),
		Balance:  fs.Balance,
		Currency: common.MustEnum[shared.Currency](fs.Currency),
		Details:  details,
	}
}

func (h *Handlers) ListCategories(ctx context.Context, request ListCategoriesRequestObject) (ListCategoriesResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	categories, err := h.queryHandlers.ListCategories(ctx, queries.ListCategories{Session: session})
	if err != nil {
		return nil, err
	}

	items := make([]Category, 0, len(categories))
	for _, c := range categories {
		subs := make([]SubCategory, 0, len(c.SubCategories))
		for _, s := range c.SubCategories {
			subs = append(subs, SubCategory{
				Uuid:        domain.CategoryUUID{UUID: common.MustUUIDFromString(s.UUID)},
				Name:        s.Name,
				Description: s.Description,
			})
		}

		items = append(items, Category{
			Uuid:          domain.CategoryUUID{UUID: common.MustUUIDFromString(c.UUID)},
			Name:          c.Name,
			Description:   c.Description,
			SubCategories: subs,
		})
	}

	return ListCategories200JSONResponse{Items: items}, nil
}

func (h *Handlers) UpsertCategories(ctx context.Context, request UpsertCategoriesRequestObject) (UpsertCategoriesResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, common.NewInvalidInputError("body-required", "request body is required")
	}

	inputs := make([]commands.CategoryInput, 0, len(request.Body.Categories))
	for _, c := range request.Body.Categories {
		var subs []commands.SubCategoryInput
		if c.SubCategories != nil {
			for _, s := range *c.SubCategories {
				subs = append(subs, commands.SubCategoryInput{UUID: s.Uuid, Name: s.Name, Description: s.Description})
			}
		}

		inputs = append(inputs, commands.CategoryInput{
			UUID:          c.Uuid,
			Name:          c.Name,
			Description:   c.Description,
			SubCategories: subs,
		})
	}

	uuids, err := h.commandHandlers.UpsertCategory(ctx, commands.UpsertCategory{
		Session:    session,
		Categories: inputs,
	})
	if err != nil {
		return nil, err
	}

	return UpsertCategories200JSONResponse{CategoryUuids: uuids}, nil
}

func (h *Handlers) GetFundSource(ctx context.Context, request GetFundSourceRequestObject) (GetFundSourceResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	detail, err := h.queryHandlers.GetFundSource(ctx, queries.GetFundSource{Session: session, FundSourceUUID: request.FundSourceUuid})
	if err != nil {
		return nil, err
	}

	return GetFundSource200JSONResponse{
		FundSource:    toAPIFundSource(detail.FundSource),
		LatestEntryAt: detail.LatestEntryAt,
	}, nil
}

func (h *Handlers) ListLedgerEntries(ctx context.Context, request ListLedgerEntriesRequestObject) (ListLedgerEntriesResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	params := request.Params

	page, err := shared.NewPageRequest(utils.SafeDeref(params.Page, 0), utils.SafeDeref(params.PageSize, 20))
	if err != nil {
		return nil, err
	}

	var status *domain.EntryStatus

	if params.Status != nil {
		switch *params.Status {
		case Posted:
			status = &domain.EntryStatusPosted
		case Voided:
			status = &domain.EntryStatusVoided
		}
	}

	result, err := h.queryHandlers.ListLedgerEntries(ctx, queries.ListLedgerEntries{
		Session:          session,
		Kind:             params.Kind,
		Status:           status,
		LedgerPeriodUUID: params.LedgerPeriodUuid,
		FundSourceUUID:   params.FundSourceUuid,
		CategoryUUID:     params.CategoryUuid,
		MemberUUID:       params.MemberUuid,
		FromDate:         params.FromDate,
		ToDate:           params.ToDate,
		Page:             page,
	})
	if err != nil {
		return nil, err
	}

	items := make([]LedgerEntryListItem, 0, len(result.Items))
	for _, e := range result.Items {
		items = append(items, toAPILedgerEntry(e))
	}

	return ListLedgerEntries200JSONResponse{
		Items: items,
		PageInfo: PageInfo{
			Page:       result.Page.Page,
			PageSize:   result.Page.PageSize,
			TotalCount: result.Page.TotalCount,
		},
	}, nil
}

func toAPICategoryRef(ref *queries.CategoryRef) *LedgerEntryCategoryRef {
	if ref == nil {
		return nil
	}

	return &LedgerEntryCategoryRef{
		Uuid: domain.CategoryUUID{UUID: common.MustUUIDFromString(ref.UUID)},
		Name: ref.Name,
	}
}

func (h *Handlers) GetLedgerEntry(ctx context.Context, request GetLedgerEntryRequestObject) (GetLedgerEntryResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	entry, err := h.queryHandlers.GetLedgerEntry(ctx, queries.GetLedgerEntry{
		Session:         session,
		LedgerEntryUUID: domain.LedgerEntryUUID{UUID: common.UUID(request.LedgerEntryUuid)},
	})
	if err != nil {
		return nil, err
	}

	return GetLedgerEntry200JSONResponse{Entry: toAPILedgerEntry(entry)}, nil
}

func (h *Handlers) VoidLedgerEntry(ctx context.Context, request VoidLedgerEntryRequestObject) (VoidLedgerEntryResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.commandHandlers.VoidLedgerEntry(ctx, commands.VoidLedgerEntry{
		Session:         session,
		LedgerEntryUUID: domain.LedgerEntryUUID{UUID: common.UUID(request.LedgerEntryUuid)},
		Reason:          request.Body.Reason,
	}); err != nil {
		return nil, err
	}

	return VoidLedgerEntry204Response{}, nil
}

func (h *Handlers) UpdateLedgerEntry(ctx context.Context, request UpdateLedgerEntryRequestObject) (UpdateLedgerEntryResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.commandHandlers.UpdateLedgerEntry(ctx, commands.UpdateLedgerEntry{
		Session:         session,
		LedgerEntryUUID: domain.LedgerEntryUUID{UUID: common.UUID(request.LedgerEntryUuid)},
		Description:     request.Body.Description,
		CategoryUUID:    request.Body.CategoryUuid,
		MemberUUID:      request.Body.MemberUuid,
	}); err != nil {
		return nil, err
	}

	return UpdateLedgerEntry204Response{}, nil
}

func toAPILedgerEntry(e queries.LedgerEntryListItem) LedgerEntryListItem {
	item := LedgerEntryListItem{
		Uuid:          openapi_types.UUID(common.MustUUIDFromString(e.UUID)),
		OccurredAt:    e.OccurredAt,
		Description:   e.Description,
		Direction:     LedgerEntryDirection(e.Direction),
		Amount:        e.Amount,
		BalanceBefore: e.BalanceBefore,
		BalanceAfter:  e.BalanceAfter,
		Category:      toAPICategoryRef(e.Category),
		Tag:           toAPICategoryRef(e.Tag),
		Status:        e.Status,
		Kind:          e.Kind,
		CreatedAt:     e.CreatedAt,
		CreatedBy:     e.CreatedBy,
		VoidedReason:  e.VoidedReason,
		VoidedBy:      e.VoidedBy,
		VoidedAt:      e.VoidedAt,
	}

	item.LedgerPeriod.Uuid = domain.LedgerPeriodUUID{UUID: common.MustUUIDFromString(e.LedgerPeriod.UUID)}
	item.LedgerPeriod.Name = e.LedgerPeriod.Name
	item.LedgerPeriod.Status = common.MustEnum[domain.LedgerStatus](e.LedgerPeriod.Status)

	item.FundSource.Uuid = domain.FundSourceUUID{UUID: common.MustUUIDFromString(e.FundSource.UUID)}
	item.FundSource.Name = e.FundSource.Name
	item.FundSource.BankCode = e.FundSource.BankCode
	item.FundSource.AccountNumber = e.FundSource.AccountNumber

	if e.Member != nil {
		item.Member = &LedgerEntryMemberRef{
			Uuid:     domain.MemberUUID{UUID: common.MustUUIDFromString(e.Member.UUID)},
			FullName: e.Member.FullName,
		}
	}

	item.ReversedByEntryUuid = toOpenAPIUUID(e.ReversedByEntryUUID)

	return item
}

func toOpenAPIUUID(id *string) *openapi_types.UUID {
	if id == nil {
		return nil
	}

	u := openapi_types.UUID(common.MustUUIDFromString(*id))

	return &u
}

func (h *Handlers) CreateMemberGroups(ctx context.Context, request CreateMemberGroupsRequestObject) (CreateMemberGroupsResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, common.NewInvalidInputError("body-required", "request body is required")
	}

	groups := make([]commands.MemberGroupInput, 0, len(request.Body.Groups))
	for _, g := range request.Body.Groups {
		groups = append(groups, commands.MemberGroupInput{GroupType: g.GroupType, DisplayName: g.DisplayName})
	}

	groupUUIDs, err := h.commandHandlers.CreateMemberGroups(ctx, commands.CreateMemberGroups{
		Session: session,
		Groups:  groups,
	})
	if err != nil {
		return nil, err
	}

	return CreateMemberGroups201JSONResponse{MemberGroupUuids: groupUUIDs}, nil
}

func (h *Handlers) UpdateMemberGroup(ctx context.Context, request UpdateMemberGroupRequestObject) (UpdateMemberGroupResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, common.NewInvalidInputError("body-required", "request body is required")
	}

	if err := h.commandHandlers.UpdateMemberGroup(ctx, commands.UpdateMemberGroup{
		Session:         session,
		MemberGroupUUID: request.MemberGroupUuid,
		GroupType:       request.Body.GroupType,
		DisplayName:     request.Body.DisplayName,
	}); err != nil {
		return nil, err
	}

	return UpdateMemberGroup204Response{}, nil
}

func (h *Handlers) CreateMembers(ctx context.Context, request CreateMembersRequestObject) (CreateMembersResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, common.NewInvalidInputError("body-required", "request body is required")
	}

	members := make([]commands.MemberInput, 0, len(request.Body.Members))
	for _, m := range request.Body.Members {
		members = append(members, commands.MemberInput{
			MemberGroupUUID: m.MemberGroupUuid,
			FullName:        m.FullName,
			Nickname:        m.Nickname,
		})
	}

	memberUUIDs, err := h.commandHandlers.CreateMembers(ctx, commands.CreateMembers{
		Session: session,
		Members: members,
	})
	if err != nil {
		return nil, err
	}

	return CreateMembers201JSONResponse{MemberUuids: memberUUIDs}, nil
}

func (h *Handlers) UpdateMember(ctx context.Context, request UpdateMemberRequestObject) (UpdateMemberResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, common.NewInvalidInputError("body-required", "request body is required")
	}

	if err := h.commandHandlers.UpdateMember(ctx, commands.UpdateMember{
		Session:         session,
		MemberUUID:      request.MemberUuid,
		MemberGroupUUID: request.Body.MemberGroupUuid,
		FullName:        request.Body.FullName,
		Nickname:        request.Body.Nickname,
	}); err != nil {
		return nil, err
	}

	return UpdateMember204Response{}, nil
}

func (h *Handlers) ActivateMember(ctx context.Context, request ActivateMemberRequestObject) (ActivateMemberResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.commandHandlers.ActivateMember(ctx, commands.ActivateMember{
		Session:    session,
		MemberUUID: request.MemberUuid,
	}); err != nil {
		return nil, err
	}

	return ActivateMember204Response{}, nil
}

func (h *Handlers) DeactivateMember(ctx context.Context, request DeactivateMemberRequestObject) (DeactivateMemberResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.commandHandlers.DeactivateMember(ctx, commands.DeactivateMember{
		Session:    session,
		MemberUUID: request.MemberUuid,
	}); err != nil {
		return nil, err
	}

	return DeactivateMember204Response{}, nil
}

func (h *Handlers) GetMember(ctx context.Context, request GetMemberRequestObject) (GetMemberResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	member, err := h.queryHandlers.GetMember(ctx, queries.GetMember{Session: session, MemberUUID: request.MemberUuid})
	if err != nil {
		return nil, err
	}

	return GetMember200JSONResponse{Member: toAPIMember(member)}, nil
}

func toAPIMember(m queries.Member) MemberListItem {
	return MemberListItem{
		Uuid:     domain.MemberUUID{UUID: common.MustUUIDFromString(m.UUID)},
		FullName: m.FullName,
		Nickname: m.Nickname,
		Active:   m.Active,
		MemberGroup: MemberGroupRef{
			Uuid:        domain.MemberGroupUUID{UUID: common.MustUUIDFromString(m.Group.UUID)},
			GroupType:   m.Group.GroupType,
			DisplayName: m.Group.DisplayName,
		},
	}
}

func (h *Handlers) ListMembers(ctx context.Context, request ListMembersRequestObject) (ListMembersResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	params := request.Params

	page, err := shared.NewPageRequest(utils.SafeDeref(params.Page, 0), utils.SafeDeref(params.PageSize, 0))
	if err != nil {
		return nil, err
	}

	result, err := h.queryHandlers.ListMembers(ctx, queries.ListMembers{
		Session:         session,
		MemberGroupUUID: params.MemberGroupUuid,
		Active:          params.Active,
		Search:          params.Search,
		Page:            page,
	})
	if err != nil {
		return nil, err
	}

	items := make([]MemberListItem, 0, len(result.Items))
	for _, m := range result.Items {
		items = append(items, toAPIMember(m))
	}

	return ListMembers200JSONResponse{
		Items: items,
		PageInfo: PageInfo{
			Page:       result.Page.Page,
			PageSize:   result.Page.PageSize,
			TotalCount: result.Page.TotalCount,
		},
	}, nil
}

func (h *Handlers) ListMemberGroups(ctx context.Context, request ListMemberGroupsRequestObject) (ListMemberGroupsResponseObject, error) {
	session, err := sessionFromRequest(ctx)
	if err != nil {
		return nil, err
	}

	groups, err := h.queryHandlers.ListMemberGroups(ctx, queries.ListMemberGroups{Session: session})
	if err != nil {
		return nil, err
	}

	items := make([]MemberGroupListItem, 0, len(groups))
	for _, g := range groups {
		items = append(items, MemberGroupListItem{
			Uuid:             domain.MemberGroupUUID{UUID: common.MustUUIDFromString(g.UUID)},
			GroupType:        g.GroupType,
			DisplayName:      g.DisplayName,
			MemberCount:      g.MemberCount,
			TotalMemberCount: g.TotalMemberCount,
		})
	}

	return ListMemberGroups200JSONResponse{Items: items}, nil
}
