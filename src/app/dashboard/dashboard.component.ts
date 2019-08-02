import { AfterViewInit, Component, OnInit } from '@angular/core';
import {
  DateDto,
  LeadFilter,
  LeadStatusDto,
  Source,
  Statistic, StatisticChangeStatus,
  StatisticModeMap, StatisticTotal
} from '../../api';
import { StatisticService } from '../core/services/statistic.service';
import { SpinnerService } from '../core/spinner.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { DateService, TimeUnit } from '../core/date.service';
import { SortFunction } from '../shared/grid/utils';
import { LineData } from '../../api/api-dashboard';
import { ChartOptions, ChartType, ChartDataSets } from 'chart.js';
import { LeadsService } from '../core/services/leads.service';
import { SourcesService } from '../core/services/sources.service';
import { finalize } from 'rxjs/operators';
import { forkJoin } from 'rxjs';
import { FilterQuery, FilterQueryService } from '../core/services/filter-query.service';
import { LeadFilterForm } from '../leads/list/list.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  providers: [
    StatisticService
  ]
})
export class DashboardComponent implements OnInit {

  statistic: Statistic;

  state: {
    itemsPerPage: 100
  };

  form: FormGroup;

  listFromFilter: LineData[];
  leadStatusList: LeadStatusDto[];
  sourceList: Source[];

  barChartLabels: string[];
  barChartType: ChartType = 'bar';
  barChartLegend = true;
  barChartOptions: ChartOptions = {
    responsive: true,
    // We use these empty structures as placeholders for dynamic theming.
    scales: { xAxes: [{}], yAxes: [{}] },
    plugins: {
      datalabels: {
        anchor: 'end',
        align: 'end'
      }
    }
  };

  barChartData: ChartDataSets[];

  loading = true;

  statisticLeadTotal: StatisticTotal;
  tableChangeStatus: StatisticChangeStatus[];
  isShowChart = false;

  readonly modes = StatisticModeMap;

  constructor(
    private statisticService: StatisticService,
    private fb: FormBuilder,
    private dateService: DateService,
    private spinner: SpinnerService,
    private leadsService: LeadsService,
    private sourcesService: SourcesService,
    private router: Router,
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadStatistic();
    this.load();
    this.leadsService
      .getStatusList()
      .subscribe(list => this.leadStatusList = list);
    this.sourcesService
      .getList()
      .subscribe(list => this.sourceList = list);
  }

  get dateCompare(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get formFilter(): LeadFilter {
    const form = this.form.getRawValue();
    return {
      ...form,
      from: this.dateService.getIsoDate(form.from),
      to: this.dateService.getIsoDate(form.to)
    };
  }

  getStatusName(id: number): string {
    return this.leadStatusList
      && this.leadStatusList.find(st => st.id === id).name;
  }

  getPercent(from: number, to: number): number {
    return Math.ceil(to / from * 100);
  }

  clickOnRow(item: StatisticChangeStatus): void {
    const data = {
      ...this.form.getRawValue(),
      status_list: [item.to]
    };
    delete(data.mode);
    FilterQuery.navigate(this.router, data, ['/leads']);
  }

  loadStatistic(): void {
    this.spinner.show();
    this.statisticService
      .loadTotal()
      .subscribe(statistic => {
        this.spinner.hide();
        this.statistic = statistic;
      }, er => {
        this.spinner.hide();
      });
  }

  load(): void {
    this.spinner.show();
    this.loading = true;

    forkJoin(
      this.leadsService.getStatusList(),
      this.statisticService.loadStatistic(this.formFilter)
    ).pipe(
      finalize(() => {
        this.spinner.hide();
        this.loading = false;
      })
    ).subscribe(data => {
      const [statusList, statistic] = data;
      const chartData = statistic.chart;

      this.statisticLeadTotal = {
        ...statistic.total,
        0: this.aggregateTotal(statistic.total)
      };

      this.tableChangeStatus = statistic.table;

      if (chartData && chartData.length) {
        this.barChartLabels = chartData[0].meta.map(meta => meta.label);
        this.barChartData = chartData
          .map(item => this.findLabel(item, statusList))
          .filter(item => !!item);
        this.isShowChart = true;
      } else {
        this.isShowChart = false;
      }
    });
  }

  private findLabel(item, statusList) {
    const status = statusList.find(st => st.id === item.label);
    if (status) {
      return {
        ...item,
        label: status.name
      };
    } else {
      return null;
    }
  }

  initForm(): void {
    this.form = this.fb.group({
      from: this.dateService.add(
        this.dateService.getDtoNow(),
        -1,
        TimeUnit.MONTH
      ),
      to: this.dateService.getDtoNow(),
      mode: 'day',
      status_list: '',
      source_list: ''
    });
  }

  getMark(date: DateDto): string {
    switch (this.form.value.mode) {
      case 'day':
        return this.dateService.getStringFromDto(date, true);

      case 'week':
        return this.dateService.getStringFromDto(date, true);

      case 'month':
        return this.dateService.months[date.month - 1];

      case 'year':
        return date.year.toString();
    }
  }

  onChartClick(event): void {
    console.log('event', event);
  }

  onChartHover(event): void {
    console.log('hover', event);
  }

  private aggregateTotal(list: StatisticTotal): number {
    return Object.values(list).reduce((prev, next) => prev + next, 0);
  }

}
